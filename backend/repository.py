"""
repository.py
-------------
All database operations for the app.
Import these functions in app.py and call them from your Flask routes.

Every function that writes data calls db.session.commit() internally,
so callers don't need to manage transactions themselves.
"""

import random
import string

from database import db
from models import Attendee, Party


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _generate_code(length: int = 8) -> str:
    """Return a random uppercase alphanumeric code with dash, e.g. 'A3KZ-91YV'."""
    chars = string.ascii_uppercase + string.digits
    code = "".join(random.choices(chars, k=length))
    # Format as XXXX-XXXX
    return code[:4] + '-' + code[4:]


def _unique_code() -> str:
    """Keep generating until we find a code not already in the DB."""
    for _ in range(10):          # safety limit – astronomically unlikely to loop
        code = _generate_code()
        if not Party.query.filter_by(code=code).first():
            return code
    raise RuntimeError("Could not generate a unique party code after 10 attempts.")


# ---------------------------------------------------------------------------
# Party functions
# ---------------------------------------------------------------------------

def create_party(title: str, organizer_name: str, location: str = None, starts_at=None) -> Party:
    """
    Create a new party and return it.

    Example:
        party = create_party("Halloween Bash", "Alice", location="123 Main St")
        print(party.code)   # e.g. "A3KZ91"
    """
    party = Party(
        code=_unique_code(),
        title=title,
        organizer_name=organizer_name,
        location=location,
        starts_at=starts_at,
    )
    db.session.add(party)
    db.session.commit()
    return party


def get_party_by_code(code: str) -> Party | None:
    """
    Return the Party with the given invite code, or None if not found.
    Accepts both formats: with dash (A3KZ-91) or without (A3KZ91).

    Example:
        party = get_party_by_code("A3KZ-91")
        if party is None:
            return "Invalid code", 404
    """
    # Normalize: uppercase, remove dashes and spaces
    import re
    normalized = re.sub(r"[^A-Za-z0-9]", "", code or "").upper()
    
    # Try to find by exact match (with dash format XXXX-XXXX)
    # Since we store codes with dashes, we need to convert back
    if len(normalized) >= 4:
        with_dash = normalized[:4] + "-" + normalized[4:]
        return Party.query.filter_by(code=with_dash).first()
    
    return None


# ---------------------------------------------------------------------------
# Attendee functions
# ---------------------------------------------------------------------------

def join_party(code: str, name: str) -> Attendee:
    """
    Add an attendee to a party identified by its invite code.
    Raises ValueError if the code is invalid.

    Example:
        attendee = join_party("A3KZ91", "Bob")
    """
    party = get_party_by_code(code)
    if party is None:
        raise ValueError(f"No party found with code '{code}'.")

    attendee = Attendee(party_id=party.id, name=name, status="going")
    db.session.add(attendee)
    db.session.commit()
    return attendee


def update_rsvp(attendee_id: int, status: str) -> Attendee:
    """
    Set an attendee's status to "going" or "not_going".
    Raises ValueError if the attendee doesn't exist or the status is invalid.

    Example:
        update_rsvp(attendee_id=3, status="not_going")
    """
    if status not in ("going", "not_going"):
        raise ValueError(f"Invalid status '{status}'. Must be 'going' or 'not_going'.")

    attendee = db.session.get(Attendee, attendee_id)
    if attendee is None:
        raise ValueError(f"No attendee found with id {attendee_id}.")

    attendee.status = status
    db.session.commit()
    return attendee


def save_costume_keywords(attendee_id: int, keywords: list[str]) -> Attendee:
    """
    Store or replace an attendee's costume keywords.
    Pass a plain Python list of strings; they are stored comma-separated.
    Raises ValueError if the attendee doesn't exist.

    Example:
        save_costume_keywords(attendee_id=3, keywords=["vampire", "cape", "red"])
    """
    attendee = db.session.get(Attendee, attendee_id)
    if attendee is None:
        raise ValueError(f"No attendee found with id {attendee_id}.")

    # Normalise: lowercase, strip whitespace, drop empties
    cleaned = [kw.strip().lower() for kw in keywords if kw.strip()]
    attendee.costume_keywords = ",".join(cleaned)
    db.session.commit()
    return attendee


def get_other_costumes(party_code: str, attendee_id: int) -> list[list[str]]:
    """
    Return the costume keyword lists of every *other* going attendee in the party.
    This is used ONLY by the backend matcher — never expose this raw data to the frontend.
    Raises ValueError if the party code is invalid.

    Returns a list of keyword lists, e.g.:
        [["witch", "hat", "black"], ["pirate", "sword"]]

    Example (in a route):
        others = get_other_costumes(party_code="A3KZ91", attendee_id=3)
        result = matcher.check_uniqueness(my_keywords, others)
    """
    party = get_party_by_code(party_code)
    if party is None:
        raise ValueError(f"No party found with code '{party_code}'.")

    others = (
        Attendee.query
        .filter(
            Attendee.party_id == party.id,
            Attendee.id != attendee_id,          # exclude the requesting attendee
            Attendee.status == "going",           # only count people who are coming
            Attendee.costume_keywords != "",      # only those who submitted keywords
        )
        .all()
    )

    return [a.costume_keywords.split(",") for a in others]


def get_similar_costumes(party_code: str, keywords: list[str]) -> dict:
    """
    Find costumes with IDENTICAL keywords in the party.
    Returns list of attendees with their matching keywords.
    
    Returns:
        {
            "similar": [
                {
                    "name": "Alice",
                    "keywords": ["vampire", "cape", "red"],
                    "matching_keywords": ["vampire", "cape"]
                }
            ],
            "collision": True  # True if any matching keywords found
        }
    """
    party = get_party_by_code(party_code)
    if party is None:
        raise ValueError(f"No party found with code '{party_code}'.")

    # Get all attendees in party with costumes
    attendees_in_party = (
        Attendee.query
        .filter(
            Attendee.party_id == party.id,
            Attendee.status == "going",
            Attendee.costume_keywords != ""
        )
        .all()
    )
    
    # Normalize input keywords
    my_keywords_set = set(kw.strip().lower() for kw in keywords if kw.strip())
    
    similar_list = []
    for attendee in attendees_in_party:
        other_keywords = set(kw.strip().lower() for kw in attendee.costume_keywords.split(",") if kw.strip())
        
        # Find matching keywords (intersection)
        matching = my_keywords_set & other_keywords
        
        if matching:
            similar_list.append({
                "name": attendee.name,
                "keywords": list(other_keywords),
                "matching_keywords": list(matching)
            })
    
    return {
        "similar": similar_list,
        "collision": len(similar_list) > 0
    }


def delete_party(party_id: int) -> bool:
    """
    Delete a party and all its attendees.
    Returns True if successful.
    
    Example:
        delete_party(party_id=1)
    """
    party = db.session.get(Party, party_id)
    if party is None:
        raise ValueError(f"No party found with id {party_id}.")
    
    # Delete all attendees in this party
    Attendee.query.filter_by(party_id=party_id).delete()
    
    # Delete the party
    db.session.delete(party)
    db.session.commit()
    return True
