const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcrypt');
const { query } = require('./index');

async function upsertLocation(name, address) {
  const existing = await query('SELECT id FROM locations WHERE name = ? LIMIT 1', [name]);
  if (existing[0]) return existing[0].id;
  const id = uuidv4();
  await query('INSERT INTO locations (id, name, address) VALUES (?,?,?)', [id, name, address || null]);
  return id;
}

async function upsertUser(email, password, fullName, role = 'customer') {
  const lower = email.toLowerCase();
  const existing = await query('SELECT id FROM users WHERE email = ? LIMIT 1', [lower]);
  if (existing[0]) return existing[0].id;
  const id = uuidv4();
  const passwordHash = await bcrypt.hash(password, 10);
  await query(
    'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?,?,?,?,?)',
    [id, lower, passwordHash, fullName, role]
  );
  return id;
}

async function upsertCar(payload) {
  const { make, model, year, dailyRate, locationId, vin = null, licensePlate = null } = payload;
  const existing = await query(
    'SELECT id FROM cars WHERE make = ? AND model = ? AND year = ? LIMIT 1',
    [make, model, year]
  );
  if (existing[0]) return existing[0].id;
  const id = uuidv4();
  await query(
    `INSERT INTO cars (id, make, model, year, vin, license_plate, daily_rate, status, location_id)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [id, make, model, year, vin, licensePlate, dailyRate, 'available', locationId]
  );
  return id;
}

async function addImage(carId, url) {
  await query('INSERT INTO car_images (id, car_id, url) VALUES (?,?,?)', [uuidv4(), carId, url]);
}

async function main() {
  const locCity = await upsertLocation('City Branch', '123 Main St');
  const locAirport = await upsertLocation('Airport Branch', 'Airport Ave');

  await upsertUser('admin@example.com', 'admin123', 'Admin User', 'admin');
  await upsertUser('customer@example.com', 'customer123', 'Customer One', 'customer');

  const car1 = await upsertCar({ make: 'Toyota', model: 'Corolla', year: 2021, dailyRate: 45.0, locationId: locCity });
  const car2 = await upsertCar({ make: 'Honda', model: 'Civic', year: 2022, dailyRate: 50.0, locationId: locAirport });
  const car3 = await upsertCar({ make: 'Ford', model: 'Escape', year: 2020, dailyRate: 60.0, locationId: locCity });

  await addImage(car1, 'https://via.placeholder.com/640x360?text=Toyota+Corolla');
  await addImage(car2, 'https://via.placeholder.com/640x360?text=Honda+Civic');
  await addImage(car3, 'https://via.placeholder.com/640x360?text=Ford+Escape');

  // eslint-disable-next-line no-console
  console.log('Seed complete.');
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Seed failed:', err);
  process.exit(1);
});
