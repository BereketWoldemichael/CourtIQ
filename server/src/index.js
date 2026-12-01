const { createApp } = require('./app');

const PORT = process.env.PORT || 5050;
createApp().listen(PORT, () => console.log(`CourtIQ server on http://localhost:${PORT}`));
