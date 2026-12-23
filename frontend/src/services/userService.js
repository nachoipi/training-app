// User service. Thin wrapper around /api/users/* and /api/athletes (the
// trainer's own athletes and invitations, plus the athlete's answers). Profile
// edits go through updateMe — the backend returns a fresh JWT so the caller
// must persist both the new user blob and the new token (see authService).
import { apiFetch } from '../api/httpClient.js';
import { ATHLETES, INVITATIONS, USERS_ME, USERS_ME_PASSWORD } from '../api/endpoints.js';

export const userService = {
    listAthletes: () => apiFetch(ATHLETES),

    // Coach: invite by email or username -> { link }.
    createInvite: (identifier) =>
        apiFetch(`${ATHLETES}/invites`, { method: 'POST', body: JSON.stringify({ identifier }) }),
    listInvites: () => apiFetch(`${ATHLETES}/invites`),
    revokeInvite: (id) => apiFetch(`${ATHLETES}/invites/${id}`, { method: 'DELETE' }),

    // Athlete: pending coach invitations and the answer to one.
    listInvitations: () => apiFetch(INVITATIONS),
    answerInvitation: (id, accept) =>
        apiFetch(`${INVITATIONS}/${id}/${accept ? 'accept' : 'reject'}`, { method: 'POST' }),

    // PATCH the current user's profile. Returns { user, token }. The token is
    // re-issued because the JWT payload embeds name/email/avatar — without
    // refreshing it, req.user on subsequent requests would be stale.
    updateMe: (payload) =>
        apiFetch(USERS_ME, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        }),

    // Change the password (verifies the current one). Returns { message, token };
    // the caller stores the fresh token (see authService.setToken).
    changePassword: (currentPassword, newPassword) =>
        apiFetch(USERS_ME_PASSWORD, {
            method: 'PATCH',
            body: JSON.stringify({ currentPassword, newPassword }),
        }),
};
