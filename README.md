# SWYNEX Task 2: Build Express API (Service Marketplace, simulated)

**Intern:** Anam Fatima Athar Parvez Dafedar
**Program:** SWYNEX MERN Stack Development Internship, Task 2

This project is a small Express API for the listings of a simulated service marketplace. It builds on my Task 1 data model. All the data is synthetic and was supplied by SWYNEX in `data/practice-data.csv`. There is no real customer data anywhere in it, and the two API keys in the project are demo values for local testing only.

## What I built
An API where listings can be read, created, updated and deleted. Every request is checked before it is accepted, and only an admin can change data. A reader can only look at it.

## Tools
- Node.js and npm
- Express for the API
- Mongoose for the validation rules (I reused my Task 1 schema)
- VS Code
- curl.exe to try the routes by hand

## Project structure

data/                    the original files from SWYNEX, never edited
models/Listing.js        the schema from Task 1
src/app.js               the routes and input checks
src/middleware/auth.js   the access control
src/store.js             loads the CSV into memory
src/server.js            starts the API
scripts/test-api.js      sends requests and records the results
output/                  created when I run the tests
screenshots/             terminal screenshot of the test run


## How to run

npm install
npm start

The API runs at http://localhost:3000. To run the tests, I stop the server first and then run:

npm test

This sends 16 real requests to the API and saves expected and observed results in `output/validation-results.csv`.

## Original to output
`data/practice-data.csv` is loaded into memory when the server starts. The API reads and changes that data. The test script then sends requests and writes what happened to `output/validation-results.csv`. The original CSV is never changed.

## Routes
| Method | Route | Who can use it | What it does |
|---|---|---|---|
| GET | /health | anyone | checks the server is running |
| GET | /api/listings | reader, admin | lists listings, with optional filters: category, status, provider, minPrice, maxPrice |
| GET | /api/listings/:id | reader, admin | gets one listing |
| POST | /api/listings | admin | creates a listing |
| PUT | /api/listings/:id | admin | updates a listing (the listing_id cannot change) |
| DELETE | /api/listings/:id | admin | deletes a listing |

## Access control
Each request sends a key in the `x-api-key` header. I made two demo keys: `demo-reader-key` can only read, and `demo-admin-key` can read and write. They can be changed with environment variables (see `.env.example`).

- No key or a wrong key gives 401, because the API does not know who is asking.
- A reader key on create, update or delete gives 403, because the person is known but is not allowed to do that.
- The admin key is allowed everything.

## Input checks
- Every listing is checked with my Task 1 schema: all five fields are required, listing_id must look like LISTING-0001, category and status must be from the allowed lists, and price cannot be negative.
- Fields that are not part of a listing are rejected.
- A wrong filter value in the URL, like category=Food, is rejected.
- A request body that is not valid JSON is rejected.
- A listing_id that already exists gives 409, and an id that does not exist gives 404.

## Trying it by hand (Windows PowerShell)

curl.exe -H "x-api-key: demo-reader-key" http://localhost:3000/api/listings
curl.exe -X POST http://localhost:3000/api/listings -H "x-api-key: demo-admin-key" -H "Content-Type: application/json" -d "{\"listing_id\":\"LISTING-0200\",\"provider\":\"Provider A\",\"category\":\"Home\",\"price\":75,\"status\":\"open\"}"

In PowerShell I have to type `curl.exe`, because plain `curl` is a different command there.

## Assumptions
- The 24 rows in practice-data.csv are the starting data, and the categories and statuses in that file are the allowed values.
- Price is a plain number with no currency, because the data dictionary does not give a unit.
- A missing value is an error. I reject it and never fill it in on my own.

## Decisions
- I reused the schema from Task 1 so the API and the data model follow the same rules.
- I kept the data in memory, loaded from the CSV, so the project runs without installing MongoDB.
- I used two roles checked through an x-api-key header, so I could show both 401 and 403 clearly.
- Create, update and delete are admin only, so a reader cannot change anything.
- Unknown fields are rejected, so wrong or misspelled fields do not slip in quietly.

## Validation evidence
I ran `npm test` and all 16 tests passed. The screenshot is in `screenshots/terminal-output.png`, and the full results are in `output/validation-results.csv`.

| Test | Case | Expected | Observed | Result |
|---|---|---|---|---|
| T01 | List all listings with the reader key | 200 | 200, count 24 | PASS |
| T02 | Get one listing, LISTING-0001 | 200 | 200, the listing returned | PASS |
| T03 | Filter by category Home and status open | 200 | 200, count 3 | PASS |
| T04 | Admin creates a valid listing | 201 | 201, LISTING-0100 created | PASS |
| T05 | Create without provider and price | 400 | 400, "price is required", "provider is required" | PASS |
| T06 | Create with status "sold" | 400 | 400, "status must be one of: open, pending, closed" | PASS |
| T07 | Create with a negative price | 400 | 400, "price cannot be negative" | PASS |
| T08 | Create with an unknown field | 400 | 400, "unknown field(s): colour" | PASS |
| T09 | Create with a duplicate listing_id | 409 | 409, "listing_id already exists" | PASS |
| T10 | Filter with category=Food | 400 | 400, "category must be one of: Electronics, Office, Home, Accessories" | PASS |
| T11 | Request with no key | 401 | 401, "Missing or invalid x-api-key header" | PASS |
| T12 | Reader tries to create | 403 | 403, "This action needs the admin role" | PASS |
| T13 | Reader tries to delete | 403 | 403, "This action needs the admin role" | PASS |
| T14 | Get an id that does not exist | 404 | 404, "Listing not found" | PASS |
| T15 | Admin updates a price to 60 | 200 | 200, price is now 60 | PASS |
| T16 | Admin deletes LISTING-0100 | 200 | 200, "deleted" | PASS |

## Limitations
- The data is only in memory, so all changes are lost when the server restarts.
- The keys are a simple demo of access control. It is not a real login, and I plan to add JWT login later.
- The list route has no pagination.
- My CSV reader is simple and cannot handle commas inside quoted text. This file has none.
- The tests only cover the cases listed above, not every possible bad request.
