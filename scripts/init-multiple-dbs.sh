#!/bin/sh

# Script simplificado para criar múltiplos bancos de dados
# Compatível com Alpine (usa /bin/sh)

set -e
set -u

if [ -n "$POSTGRES_MULTIPLE_DATABASES" ]; then
    echo "Multiple database creation requested: $POSTGRES_MULTIPLE_DATABASES"
    for db in $(echo $POSTGRES_MULTIPLE_DATABASES | tr ',' ' '); do
        # Verificar se o banco de dados já existe
        if ! psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "SELECT 1 FROM pg_database WHERE datname = '$db'" | grep -q 1; then
            echo "Creating database: $db"
            psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "CREATE DATABASE $db"
            psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "GRANT ALL PRIVILEGES ON DATABASE $db TO $POSTGRES_USER"
        else
            echo "Database $db already exists, skipping."
        fi
    done
    echo "Multiple databases created"
fi