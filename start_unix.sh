#!/bin/bash
# Script para iniciar el frontend con Vite en Unix (Linux/Mac)

# Ir a la carpeta del proyecto (donde está este script)
cd "$(dirname "$0")"

# Instalar dependencias si no están instaladas
if [ ! -d "node_modules" ]; then
  echo "Instalando dependencias..."
  npm install
fi

# Levantar el servidor de desarrollo
echo "Iniciando servidor de desarrollo con Vite..."
npm run dev
