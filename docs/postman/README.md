# Postman collection

1. In Postman choose Import and select `StageDesk.postman_collection.json` and `StageDesk.postman_environment.json`.
2. Select the environment "StageDesk Local" (`baseUrl` = `http://localhost:8080/api`).
3. Load `docs/data.sql` into a fresh database and start the backend.
4. Run the folders Dashboard, Venues, Events, Speakers, Sessions and Registrations (each creates its own record with a unique value and cleans up). Then reload `data.sql` and run "Business Rules" in order.

Every request has a test script that asserts the expected status code. Business rule requests also assert the error message. IDs created during a run are kept in collection variables (`venueId`, `eventId`, `speakerId`, `sessionId`, `registrationId` and others).

The collection was validated as JSON but has not been run against a live database.
