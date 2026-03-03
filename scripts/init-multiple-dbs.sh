#!/bin/bash

# Script simplificado para criar múltiplos bancos de dados

set -e

set -u



if [ -n "$POSTGRES_MULTIPLE_DATABASES" ]; then

    echo "Multiple database creation requested: $POSTGRES_MULTIPLE_DATABASES"

    for db in $(echo $POSTGRES_MULTIPLE_DATABASES | tr ',' ' '); do

        echo "Creating database: $db"

        psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" -c "SELECT 'CREATE DATABASE $db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '$db')\gexec"

        psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" -c "GRANT ALL PRIVILEGES ON DATABASE $db TO $POSTGRES_USER"

    done

    echo "Multiple databases created"

fi