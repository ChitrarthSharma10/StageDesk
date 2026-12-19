# Backend verification

Use a disposable database with fresh [seed data](data.sql). The checks change records and depend on the initial IDs. Start the [backend](../README.md) first. Run the block in order in Bash with curl 7.82 or newer. Look for any FAILED lines.

The first response should show 4 events, 5 venues, 5 speakers, 8 sessions, 12 active registrations and 3 cancellations. Upcoming events depend on the current date. Check that validation errors contain fieldErrors and conflicts name the blocked action.

```bash
api=http://localhost:8080/api
check() {
  local expected=$1 method=$2 path=$3 actual
  shift 3
  local response
  response=$(curl -sS -w '%{http_code}' -X "$method" "$api/$path" "$@")
  actual=${response: -3}
  echo "${response:0:${#response}-3}"
  echo " $method $path -> $actual (expected $expected)"
  [[ $actual == "$expected" ]] || echo "FAILED $path"
}
event() {
  check "$1" "$2" "$3" --json "{\"eventCode\":\"$4\",\"eventName\":\"Sensor Lab\",\"eventType\":\"Workshop\",\"startDate\":\"2027-01-20\",\"endDate\":\"2027-01-$5\",\"eventCapacity\":$6,\"eventStatus\":\"$7\"}"
}
slot() {
  check "$1" "$2" "$3" --json "{\"eventId\":$4,\"venueId\":$5,\"speakerId\":$6,\"sessionTitle\":\"Demo\",\"startDateTime\":\"$7:00\",\"endDateTime\":\"$8:00\",\"sessionCapacity\":$9}"
}
signup() {
  check "$1" "$2" "$3" --json "{\"eventId\":$4,\"attendeeName\":\"Guest\",\"attendeeEmail\":\"$5@example.org\",\"registrationDate\":\"2027-01-10\",\"registrationStatus\":\"$6\"}"
}

check 200 GET dashboard
check 200 GET 'venues?search=maker'
check 200 GET 'events?status=PUBLISHED&search=lab'
check 200 GET 'speakers?search=MAYA'
check 200 GET 'sessions?date=2027-01-20&eventId=1&venueId=1&speakerId=1'
check 200 GET 'registrations?eventId=1&status=REGISTERED&search=ana'
check 404 GET events/999
check 400 POST speakers --json '{}'
check 400 POST venues --json '{'

# 1. Unique business keys. Use unused resources first for predictable IDs.
v='{"venueCode":"TMP","venueName":"Room","address":"Main St","city":"Pune","capacity":5}'
s='{"speakerName":"Guest","email":"guest@example.org"}'
check 201 POST venues --json "$v"
check 409 POST venues --json "$v"
check 201 POST speakers --json "$s"
check 409 POST speakers --json "$s"
event 201 POST events TEMP 20 2 DRAFT
event 409 POST events TEMP 20 2 DRAFT

# 2, 11, 12. Valid dates and capacity, reversed dates, too few seats, lost session.
event 200 PUT events/1 IOT 21 6 PUBLISHED
event 409 PUT events/1 IOT 19 6 PUBLISHED
event 409 PUT events/1 IOT 21 4 PUBLISHED
event 409 PUT events/1 IOT 20 6 PUBLISHED  # Expect 2 Calibration

# 3–6. Adjacent slot and self-update succeed. Then isolate each conflict.
t=2027-01-20T
slot 201 POST sessions 1 1 1 ${t}11 ${t}12 6
slot 200 PUT sessions/9 1 1 1 ${t}11 ${t}12 6
slot 409 POST sessions 1 1 1 ${t}12 ${t}12 6
slot 409 POST sessions 1 1 1 ${t}12 2027-01-22T10 6
slot 409 POST sessions 1 1 1 ${t}12 ${t}13 25
slot 409 POST sessions 1 1 2 ${t}10 ${t}11 6
slot 409 POST sessions 1 2 1 ${t}10 ${t}11 6
slot 409 PUT sessions/9 4 1 1 2026-12-05T12 2026-12-05T13 6

# 7–10, 15. Publication, duplicate email, cancelled email reuse and last seat.
signup 409 POST registrations 3 new REGISTERED
signup 409 POST registrations 1 ANA REGISTERED
signup 201 POST registrations 1 farah REGISTERED
signup 409 POST registrations 1 new REGISTERED
signup 409 PUT registrations/6 1 farah REGISTERED
signup 409 PUT registrations/16 2 farah REGISTERED
signup 200 PUT registrations/16 1 farah CANCELLED
signup 200 PUT registrations/6 1 farah REGISTERED
signup 200 PUT registrations/6 1 farah CANCELLED
signup 201 POST registrations 1 farah REGISTERED
event 200 PUT events/1 IOT 21 7 PUBLISHED
signup 409 PUT registrations/6 1 farah REGISTERED  # duplicate despite room

# 13–14. Cancel by PUT. Block new activity, retain history and verify deletes.
event 200 PUT events/1 IOT 21 7 CANCELLED
signup 409 PUT registrations/6 1 other REGISTERED
slot 409 POST sessions 1 1 1 ${t}12 ${t}13 6
check 409 DELETE registrations/17
check 204 DELETE registrations/16
check 409 DELETE events/1
check 409 DELETE speakers/1
check 409 DELETE venues/1
check 204 DELETE sessions/9
check 204 DELETE events/5
check 204 DELETE speakers/6
check 204 DELETE venues/6
```
