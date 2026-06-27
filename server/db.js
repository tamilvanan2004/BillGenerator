const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'bill_generator',
  port: parseInt(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function initDb() {
  let connection;
  try {
    // 1. Establish connection to create database if it doesn't exist
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      port: parseInt(process.env.DB_PORT) || 3306
    });

    const dbName = process.env.DB_NAME || 'bill_generator';
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    console.log(`✅ Database '${dbName}' verified/created`);
  } catch (error) {
    console.error('❌ Error creating database:', error.message);
  } finally {
    if (connection) await connection.end();
  }

  try {
    // 2. Initialize tables
    // users
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // companies
    await pool.query(`
      CREATE TABLE IF NOT EXISTS companies (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        address TEXT,
        city VARCHAR(255),
        state VARCHAR(255),
        zip VARCHAR(50),
        country VARCHAR(100) DEFAULT 'India',
        phone VARCHAR(50),
        email VARCHAR(255),
        gst_number VARCHAR(100),
        pan_number VARCHAR(100),
        logo_base64 LONGTEXT,
        currency VARCHAR(20) DEFAULT 'INR',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // bills
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bills (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        company_id INT NULL,
        bill_number VARCHAR(100) NOT NULL,
        bill_date DATE NOT NULL,
        due_date DATE NULL,
        customer_name VARCHAR(255) NOT NULL,
        customer_address TEXT,
        customer_email VARCHAR(255),
        customer_phone VARCHAR(50),
        customer_gst VARCHAR(100) NULL,
        subtotal DOUBLE DEFAULT 0,
        advance DOUBLE DEFAULT 0,
        tax_rate DOUBLE DEFAULT 0,
        tax_amount DOUBLE DEFAULT 0,
        discount DOUBLE DEFAULT 0,
        total DOUBLE DEFAULT 0,
        status VARCHAR(50) DEFAULT 'unpaid',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // bill_items
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bill_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        bill_id INT NOT NULL,
        description TEXT,
        quantity DOUBLE DEFAULT 0,
        unit_price DOUBLE DEFAULT 0,
        amount DOUBLE DEFAULT 0,
        FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    console.log('✅ MySQL Database Schema initialized successfully');
  } catch (error) {
    console.error('❌ Error initializing schema:', error.message);
  }
}

module.exports = {
  pool,
  initDb,
  async get(sql, params) {
    const [rows] = await pool.execute(sql, params);
    return rows[0] || null;
  },
  async all(sql, params) {
    const [rows] = await pool.execute(sql, params);
    return rows;
  },
  async run(sql, params) {
    const [result] = await pool.execute(sql, params);
    return {
      lastInsertRowid: result.insertId,
      changes: result.affectedRows
    };
  },
  async transaction(fn) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const result = await fn(connection);
      await connection.commit();
      return result;
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }
};
