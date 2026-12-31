// Services for Public pages (7), Reviews & messaging (9), Participant features (10).
(function(global){
  const { request } = global.InstantApiClient;
  const EP = global.InstantEndpoints;

  // 5. Public pages (7)
  const PublicService = {
    getEventShowcase: eventId => request(EP.PUBLIC_SHOWCASE(eventId)),
    submitFeedback: (eventId, payload) => request(EP.PUBLIC_FEEDBACK(eventId), { method:'POST', body:payload }),
    verifyCertificateGet: (code, name) => request(EP.VERIFY_CERT_GET(code, name)),
    verifyCertificatePost: (code, fullName) => request(EP.VERIFY_CERT_POST(), { method:'POST', body:{ code, fullName } }),
    viewPass: (token, format) => request(EP.VIEW_PASS(token, format), { responseType: format ? 'blob' : 'json' }),
    getRsvp: (token, response) => request(EP.RSVP_GET(token, response), { responseType:'text' }),
    confirmRsvp: (token, payload) => request(EP.RSVP_CONFIRM(token), { method:'POST', body:payload, responseType:'text' })
  };

  // 6. Reviews and messaging (9)
  const ReviewChatService = {
    createReview: payload => request(EP.REVIEW_CREATE(), { method:'POST', body:payload }),
    editReview: (reviewId, payload) => request(EP.REVIEW_EDIT(reviewId), { method:'PUT', body:payload }),
    filterReviews: (q = {}) => request(EP.REVIEW_FILTER(q)),
    getAllReviews: () => request(EP.REVIEW_ALL(), { auth:true }),
    reportReview: id => request(EP.REVIEW_REPORT(id), { method:'PATCH' }),
    deleteReview: id => request(EP.REVIEW_DELETE(id), { method:'DELETE' }),
    sendChat: payload => request(EP.CHAT_SEND(), { method:'POST', body:payload }),
    getChatHistory: (userId, organizerId) => request(EP.CHAT_HISTORY(userId, organizerId)),
    getNotifications: sendingTo => request(EP.NOTIFICATIONS(sendingTo))
  };

  // 7. Participant features (10)
  const ParticipantService = {
    submitCustomForm: (eventId, payload) => request(EP.FORM_SUBMIT(eventId), { method:'POST', body:payload, auth:true }),
    updatePlayerProfile: payload => request(EP.PLAYER_PROFILE(), { method:'PUT', body:payload, auth:true }),
    createTeam: (eventId, payload) => request(EP.TEAM_CREATE(eventId), { method:'POST', body:payload, auth:true }),
    joinTeam: (eventId, payload) => request(EP.TEAM_JOIN(eventId), { method:'POST', body:payload, auth:true }),
    transferCaptain: (eventId, teamId, newCaptainUserId) => request(EP.TEAM_TRANSFER(eventId, teamId), { method:'POST', body:{ newCaptainUserId }, auth:true }),
    getLfpTeams: eventId => request(EP.TEAM_LFP(eventId), { auth:true }),
    createSubmission: (eventId, payload) => request(EP.SUBMISSION_CREATE(eventId), { method:'POST', body:payload, auth:true }),
    bookMentorSession: (eventId, sessionId, payload) => request(EP.MENTOR_BOOK(eventId, sessionId), { method:'POST', body:payload, auth:true }),
    getMatchCredentials: (eventId, matchId) => request(EP.MATCH_CREDENTIALS(eventId, matchId), { auth:true }),
    createMatchDispute: (eventId, matchId, payload) => request(EP.MATCH_DISPUTE(eventId, matchId), { method:'POST', body:payload, auth:true })
  };

  Object.assign(global.InstantServices, { PublicService, ReviewChatService, ParticipantService });
})(window);
