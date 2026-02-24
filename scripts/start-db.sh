#!/bin/bash

# Start PostgreSQL container in detached mode
echo "Starting PostgreSQL container..."
docker compose up -d postgres

echo "PostgreSQL container started!"
echo "Connection string: postgresql://admin:admin123@localhost:5433/phrasery_db?schema=public"
echo ""
echo "To stop the database, run: npm run db:stop"
