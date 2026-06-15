const db = require('./db');

const createOrders = `
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  items TEXT NOT NULL,
  status VARCHAR(50) DEFAULT 'preparing',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
`;

const createUsers = `
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
`;

const createMenu = `
CREATE TABLE IF NOT EXISTS menu_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  price INT NOT NULL,
  img VARCHAR(1024),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
`;

async function run() {
  db.query(createOrders, (err) => {
    if (err) return console.error('Create orders failed:', err.message);
    console.log('Orders table ensured');

    db.query(createUsers, (err2) => {
      if (err2) return console.error('Create users failed:', err2.message);
      console.log('Users table ensured');

      db.query(createMenu, (err3) => {
        if (err3) return console.error('Create menu failed:', err3.message);
        console.log('Menu table ensured');
        process.exit(0);
      });
    });
  });
}

run();
