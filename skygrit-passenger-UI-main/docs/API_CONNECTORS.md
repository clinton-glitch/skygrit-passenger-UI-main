# API connectors for the passenger app

The passenger app already calls everything below (`src/lib/connectors.ts`). The server doesn't have these yet, so the app uses a fallback. When an endpoint goes live as described, the app starts using it. No change to the app is needed.

All paths start with `/api/v1/passenger`, use the passenger token and the usual response envelope. Times are UTC.

**Please note:** unknown paths under `/api/v1/passenger/**` currently return 401 / `84`. A 404 / `81` would be clearer.

| Feature | Call | Until it's ready, the app |
|---|---|---|
| Pick a flight | `GET /flights?flightNumber=WB554` | shows sample flights on the passenger's route |
| Pick a hotel | `GET /hotels?flightNumber=WB554` | shows sample hotels |
| Send the choice | extra fields on `POST /requests/quote` | writes the choice in `note` |
| Voucher, miles, bank or original payment | extra field on `POST /requests/quote` | writes the choice in `note` |
| Cancel a request | `POST /requests/{reference}/cancel` | sends the airline the message "Please cancel this request." |
| Sign in with a ticket number | `POST /auth/login` without `bookingReference` | finds the PNR in `src/lib/testTickets.ts` (test data only) |

## GET /flights

```json
{ "proposedFlightId": "f1",
  "original": { "arrivalAt": "2027-01-26T15:15:00Z", "cabinType": "ECONOMY", "aircraft": "Boeing 737-800" },
  "flights": [{ "id": "f1", "flightNumber": "WB556", "operatedBy": "RwandAir", "departureAt": "2027-01-27T12:45:00Z", "arrivalAt": "2027-01-27T15:15:00Z",
                "cabinType": "ECONOMY", "aircraft": "Boeing 737-800", "stops": 0, "stopCode": null, "seatsLeft": 4 }] }
```

`original` fills in the disrupted flight shown under "Replaces Your Previous Booking". Until it is sent, the aircraft there says "Not provided".

`proposedFlightId` is the flight shown under "Accept Alternative Flight". All flights are shown under "Rebook Flight". `aircraft`, `stops`, `stopCode` and `seatsLeft` are optional.

## GET /hotels

```json
{ "checkIn": "2027-01-26", "checkOut": "2027-01-27",
  "hotels": [{ "id": "h1", "name": "Hotel name", "distanceFromAirport": "1.2 miles from NBO", "amenities": ["Free Wi-Fi", "Breakfast"], "closestToAirport": true, "photoUrl": "https://..." }] }
```

## POST /requests/quote: extra fields

- `selection`: `{ "flightId": "f1" }` for REPROTECTION and REBOOKING, or `{ "hotelId": "h1" }` for ACCOMMODATION. Refuse one that's no longer available with 409 and a clear `message`.
- `payoutMethod`: `ORIGINAL`, `BANK`, `VOUCHER` or `MILES`, for REFUND and COMPENSATION. Bank details still go on `POST /requests`.

The app shows a voucher as worth 10% more than the quoted amount, and miles as 40,000. If these are kept, the server should return and enforce them.

## POST /requests/{reference}/cancel

Empty body. Returns the request with the new status `CANCELLED`. Allowed for 48 hours after submission while the request is PENDING, IN_PROGRESS or REVIEW. Otherwise 409 / `82`.

## POST /auth/login

A ticket number belongs to one passenger, while a PNR can be shared by many. So:

- **Ticket number and last name must be enough.** Make `bookingReference` optional: `{ "ticketNumber": "230-1234567890", "lastName": "Musa" }`. Today this returns 400 / `90` "bookingReference is required", and without a PNR the app can only sign in the test passengers listed in `src/lib/testTickets.ts`. Delete that file once this works.
- The login page asks for the ticket number and last name. The PNR is optional there and is sent as `bookingReference` when given. Please make sure every passenger has a ticket number, because those without one can't sign in.
- Compare ticket numbers by their digits only. Today `2301234567890` doesn't match `230-1234567890`.
- Keep the limit on attempts, counted per ticket number when there is no PNR, and the same 401 / `97` reply for every mismatch.
