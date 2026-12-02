/**
 * costume_check.js — guest submits a costume and sees the collision result.
 * Also polls to detect when the organizer finishes the party.
 *
 * Uses the shared request layer (Un1queApi). Load order on the page:
 *   config.js → api.js → costume_check.js
 */

let partyCheckInterval = null;

async function checkCostume() {
    const costumeDescription = document.getElementById('costume').value.trim();
    const messageDiv = document.getElementById('message');
    const resultBox = document.getElementById('resultBox');
    const resultContent = document.getElementById('resultContent');

    const partyCode = sessionStorage.getItem('partyCode');
    const attendeeId = sessionStorage.getItem('attendeeId');

    if (!costumeDescription) {
        messageDiv.innerHTML = '<span style="color: #d9534f;">❌ Please describe your costume!</span>';
        return;
    }
    if (!partyCode || !attendeeId) {
        messageDiv.innerHTML = '<span style="color: #d9534f;">❌ Party not found. Please join a party first.</span>';
        return;
    }

    messageDiv.innerHTML = '<span style="color: #FF8C00;">⏳ Checking for collisions...</span>';
    resultBox.classList.remove('show');

    try {
        const data = await Un1queApi.post(
            `/api/parties/${encodeURIComponent(partyCode)}/attendees/${encodeURIComponent(attendeeId)}/costume`,
            { description: costumeDescription }
        );

        if (data.result) {
            messageDiv.innerHTML = '<span style="color: #5cb85c;">✓ Costume saved!</span>';
            resultContent.innerHTML = renderResult(data.result);
            resultBox.classList.add('show');
        } else {
            messageDiv.innerHTML = `<span style="color: #d9534f;">❌ Error: ${data.message || 'Unknown error'}</span>`;
        }
    } catch (error) {
        messageDiv.innerHTML = `<span style="color: #d9534f;">❌ ${error.message}</span>`;
    }
}

/** Build the result HTML from a UniquenessResult-shaped object. */
function renderResult(result) {
    const level = result.level || 'unknown';
    const shared = (result.shared_keywords && result.shared_keywords.join(', ')) || 'N/A';

    if (level === 'clash') {
        return `
            <div class="collision-found clash">
                <strong>🚨 CLASH DETECTED!</strong>
                Someone else has the same costume!<br>
                <strong>Matching keywords:</strong> ${shared}<br>
                <strong>Costumes with clash:</strong> ${result.clash_count || 0}
            </div>`;
    }
    if (level === 'similar') {
        return `
            <div class="collision-found similar">
                <strong>⚠️ SIMILAR COSTUME</strong>
                Someone has a similar costume<br>
                <strong>Matching keywords:</strong> ${shared}<br>
                <strong>Similar costumes:</strong> ${result.similar_count || 0}
            </div>`;
    }
    return `
        <div class="collision-found unique">
            <strong>✓ UNIQUE!</strong>
            Your costume is unique in this party!
        </div>`;
}

/** Poll the backend; a 404 means the organizer finished the party. */
async function checkIfPartyFinished() {
    const partyCode = sessionStorage.getItem('partyCode');
    if (!partyCode) return;

    try {
        await Un1queApi.get(`/api/parties/${encodeURIComponent(partyCode)}`);
    } catch (error) {
        if (error.status === 404) {
            clearInterval(partyCheckInterval);
            showPartyFinishedModal();
        }
        // Other errors (e.g. transient network): keep polling.
    }
}

function showPartyFinishedModal() {
    const modal = document.getElementById('partyFinishedModal');
    if (modal) modal.style.display = 'block';
}

function goHome() {
    sessionStorage.clear();
    window.location.href = 'index.html';
}

window.addEventListener('load', () => {
    const partyCode = sessionStorage.getItem('partyCode');
    const attendeeId = sessionStorage.getItem('attendeeId');
    const finishPassword = sessionStorage.getItem('finishPassword');

    if (!partyCode || !attendeeId) {
        alert('Party not found. Please join a party first.');
        window.location.href = 'join_room.html';
        return;
    }

    // Show finish button if organizer has a password set
    if (finishPassword) {
        document.getElementById('finishButtonContainer').style.display = 'block';
    }

    partyCheckInterval = setInterval(checkIfPartyFinished, 2000);
});

window.addEventListener('beforeunload', () => {
    if (partyCheckInterval) clearInterval(partyCheckInterval);
});

/**
 * Show the password modal to confirm finishing the party.
 */
function confirmFinishParty() {
    document.getElementById('passwordModal').style.display = 'block';
    document.getElementById('finishPasswordInput').focus();
}

/**
 * Close the password modal.
 */
function closePasswordModal() {
    document.getElementById('passwordModal').style.display = 'none';
    document.getElementById('finishPasswordInput').value = '';
}

/**
 * Submit the password and finish the party.
 */
async function submitFinishParty() {
    const password = document.getElementById('finishPasswordInput').value.trim();
    const partyCode = sessionStorage.getItem('partyCode');

    if (!password) {
        alert('Please enter the password.');
        return;
    }

    try {
        const data = await Un1queApi.post(`/api/parties/${partyCode}/finish`, { password });
        
        if (data.success) {
            closePasswordModal();
            alert('Party finished! All guests kicked out.');
            sessionStorage.clear();
            window.location.href = 'index.html';
        } else {
            alert(data.message || 'Failed to finish party.');
        }
    } catch (error) {
        if (error.status === 403) {
            alert('Incorrect password.');
        } else {
            alert(error.message || 'Error finishing party.');
        }
        document.getElementById('finishPasswordInput').value = '';
    }
}

// Close modal when clicking outside
window.onclick = function (event) {
    const modal = document.getElementById('passwordModal');
    if (event.target === modal) {
        closePasswordModal();
    }
};
