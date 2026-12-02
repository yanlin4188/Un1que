/**
 * room.js
 * -------
 * Organizer's party room page. The organizer lands here after creating a party
 * and can see the party code, member list, and finish the party at any time.
 *
 * Session data (populated by create_room.js):
 *   - sessionStorage.partyCode: party code (XXXX-XXXX form)
 *   - sessionStorage.attendeeId: organizer's attendee ID
 *   - sessionStorage.organizerName: organizer's name
 *
 * On page load:
 *   1. Display the party code
 *   2. Fetch and display the member list
 *   3. Poll for member updates every 2 seconds
 */

let pollInterval = null;
const POLL_INTERVAL_MS = 2000;

/**
 * Initialize the room page on load.
 */
function loadRoom() {
  const partyCode = sessionStorage.getItem('partyCode');
  const finishCode = sessionStorage.getItem('finishCode');
  const organizerName = sessionStorage.getItem('organizerName');

  if (!partyCode || !organizerName) {
    showMessage('Invalid session. Redirecting to home...', 'error');
    setTimeout(() => window.location.href = 'index.html', 2000);
    return;
  }

  // Display the party code and finish code
  document.getElementById('partyCode').textContent = partyCode;
  document.getElementById('finishCode').textContent = finishCode || '000';

  // Fetch and display members once, then set up polling
  fetchAndDisplayMembers();
  pollInterval = setInterval(fetchAndDisplayMembers, POLL_INTERVAL_MS);
}

/**
 * Fetch the current party details and display the member list.
 */
async function fetchAndDisplayMembers() {
  const partyCode = sessionStorage.getItem('partyCode');
  if (!partyCode) return;

  try {
    const data = await Un1queApi.get(`/api/parties/${partyCode}`);
    if (!data.success || !data.party) {
      showMessage('Party not found. It may have been deleted.', 'error');
      return;
    }

    const members = data.party.members || [];
    const attendeeId = sessionStorage.getItem('attendeeId');

    // Build the member list HTML
    const membersList = document.getElementById('membersList');
    membersList.innerHTML = '';

    if (members.length === 0) {
      membersList.innerHTML = '<div style="color: #999; font-size: 13px;">No members yet</div>';
      return;
    }

    members.forEach((member) => {
      const badge = document.createElement('div');
      badge.className = 'member-badge';

      // Mark the organizer
      if (member.name === sessionStorage.getItem('organizerName')) {
        badge.classList.add('you');
        badge.textContent = `${member.name} (organizer)`;
      } else {
        badge.textContent = member.name;
      }

      // Show costume status
      if (member.has_costume) {
        badge.textContent += ' ✓';
      }

      membersList.appendChild(badge);
    });
  } catch (err) {
    // Silently fail on network errors during polling; don't spam the message box
    if (err.status === 404) {
      showMessage('Party was deleted.', 'error');
      clearInterval(pollInterval);
    }
  }
}

/**
 * Copy the party code to the clipboard.
 */
async function copyCode() {
  const partyCode = document.getElementById('partyCode').textContent;
  try {
    await navigator.clipboard.writeText(partyCode);
    showMessage('Code copied!', 'success');
    setTimeout(() => clearMessage(), 2000);
  } catch (err) {
    showMessage('Failed to copy code.', 'error');
  }
}

/**
 * Show the confirmation modal before finishing the party.
 */
function confirmFinishParty() {
  document.getElementById('confirmModal').style.display = 'block';
}

/**
 * Close the confirmation modal without finishing.
 */
function closeModal() {
  document.getElementById('confirmModal').style.display = 'none';
}

/**
 * Finish the party: POST to /api/parties/<code>/finish, then redirect home.
 * Clears sessionStorage and stops polling.
 */
async function finishParty() {
  closeModal();
  const partyCode = sessionStorage.getItem('partyCode');

  if (!partyCode) {
    showMessage('Invalid session.', 'error');
    return;
  }

  showMessage('Finishing party...', 'loading');

  try {
    const data = await Un1queApi.post(`/api/parties/${partyCode}/finish`, {});
    if (data.success) {
      showMessage('Party finished. All guests kicked out.', 'success');
      clearInterval(pollInterval);
      sessionStorage.clear();
      setTimeout(() => window.location.href = 'index.html', 2000);
    } else {
      showMessage(data.message || 'Failed to finish party.', 'error');
    }
  } catch (err) {
    showMessage(err.message || 'Error finishing party.', 'error');
  }
}

/**
 * Go back home without finishing the party.
 * Clears sessionStorage and stops polling.
 */
function goHome() {
  if (confirm('Leave without finishing the party? Guests can still see and join it.')) {
    clearInterval(pollInterval);
    sessionStorage.clear();
    window.location.href = 'index.html';
  }
}

/**
 * Display a message in the message box.
 * Classes: message-loading, message-success, message-error.
 */
function showMessage(text, type = 'loading') {
  const msgBox = document.getElementById('message');
  msgBox.textContent = text;
  msgBox.className = `message-${type}`;
  msgBox.style.display = 'block';
}

/**
 * Clear the message box.
 */
function clearMessage() {
  const msgBox = document.getElementById('message');
  msgBox.textContent = '';
  msgBox.className = '';
  msgBox.style.display = 'none';
}

/**
 * Close the modal when clicking outside of it.
 */
window.onclick = function (event) {
  const modal = document.getElementById('confirmModal');
  if (event.target === modal) {
    closeModal();
  }
};

// Initialize the room on page load
document.addEventListener('DOMContentLoaded', loadRoom);
