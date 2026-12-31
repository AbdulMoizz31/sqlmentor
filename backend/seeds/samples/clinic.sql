-- Appointments and doctors at a clinic. All people are made up.
CREATE TABLE doctors (
  doctor_id  INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  speciality TEXT NOT NULL,
  -- The senior doctor this one reports to.
  senior_id  INTEGER REFERENCES doctors(doctor_id)
);

CREATE TABLE patients (
  patient_id INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  birth_year INTEGER NOT NULL,
  city       TEXT NOT NULL
);

CREATE TABLE rooms (
  room_id INTEGER PRIMARY KEY,
  name    TEXT NOT NULL,
  floor   INTEGER NOT NULL
);

CREATE TABLE appointments (
  appointment_id INTEGER PRIMARY KEY,
  doctor_id      INTEGER NOT NULL REFERENCES doctors(doctor_id),
  patient_id     INTEGER NOT NULL REFERENCES patients(patient_id),
  room_id        INTEGER REFERENCES rooms(room_id),
  starts_at      TEXT NOT NULL,
  status         TEXT NOT NULL,
  fee            INTEGER
);

INSERT INTO doctors VALUES
  (1, 'Dr Amina Qureshi', 'General', NULL),
  (2, 'Dr Kamran Siddiqui', 'Heart', NULL),
  (3, 'Dr Lubna Farhan', 'Children', 1),
  (4, 'Dr Omer Chaudhry', 'General', 1),
  (5, 'Dr Sadia Mahmood', 'Skin', 1),
  (6, 'Dr Waqas Anwar', 'Heart', 2);

INSERT INTO patients VALUES
  (1, 'Junaid Akram', 1988, 'Lahore'),
  (2, 'Parveen Bibi', 1956, 'Lahore'),
  (3, 'Zoya Haider', 2018, 'Kasur'),
  (4, 'Adeel Rauf', 1975, 'Lahore'),
  (5, 'Mahnoor Tahir', 2001, 'Sheikhupura'),
  (6, 'Ghulam Rasool', 1949, 'Kasur'),
  (7, 'Areeba Naveed', 2020, 'Lahore'),
  (8, 'Shahid Mehmood', 1968, 'Gujranwala'),
  (9, 'Iqra Zaman', 1995, 'Lahore'),
  (10, 'Yasir Hameed', 1983, 'Sheikhupura');

INSERT INTO rooms VALUES
  (1, 'G1', 0),
  (2, 'G2', 0),
  (3, 'F1', 1),
  (4, 'F2', 1);

INSERT INTO appointments VALUES
  (1, 1, 1, 1, '2026-09-01 09:00', 'done', 1500),
  (2, 2, 2, 3, '2026-09-01 09:30', 'done', 3000),
  (3, 3, 3, 2, '2026-09-01 10:00', 'done', 2000),
  (4, 1, 4, 1, '2026-09-01 10:30', 'missed', NULL),
  (5, 5, 5, 4, '2026-09-02 09:00', 'done', 2500),
  (6, 2, 6, 3, '2026-09-02 09:30', 'done', 3000),
  (7, 3, 7, 2, '2026-09-02 11:00', 'done', 2000),
  (8, 6, 8, 3, '2026-09-03 09:00', 'cancelled', NULL),
  (9, 1, 2, 1, '2026-09-03 09:30', 'done', 1500),
  (10, 2, 2, 3, '2026-09-08 09:30', 'done', 3000),
  (11, 5, 9, 4, '2026-09-08 10:00', 'missed', NULL),
  (12, 1, 1, 1, '2026-09-09 09:00', 'done', 1500),
  (13, 6, 6, 3, '2026-09-10 12:00', 'booked', NULL),
  (14, 3, 3, NULL, '2026-09-11 10:00', 'booked', NULL);
