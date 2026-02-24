#!/bin/bash

# Stop PostgreSQL container
echo "Stopping PostgreSQL container..."
docker compose stop postgres

echo "PostgreSQL container stopped."
echo ""
echo "Note: Data is preserved. To remove the container and data, run: docker compose down -v"
