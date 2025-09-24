#!/bin/bash

# VR Healing Protocol - HTTPS Development Server
echo "🔒 Starting VR Healing Protocol with HTTPS..."
echo ""

# Check if certificates exist
if [ ! -f "certs/localhost-cert.pem" ] || [ ! -f "certs/localhost-key.pem" ]; then
    echo "🔑 Generating SSL certificates..."
    mkdir -p certs
    openssl req -x509 -newkey rsa:4096 -keyout certs/localhost-key.pem -out certs/localhost-cert.pem -days 365 -nodes -subj "/C=US/ST=Development/L=Localhost/O=VR Healing Protocol/CN=localhost"
    echo "✅ SSL certificates generated"
fi

echo "🚀 Starting HTTPS server..."
echo ""
echo "📍 Available URLs:"
echo "  • Main App: https://localhost:3000/"
echo "  • Diagnostic: https://localhost:3000/test-loading.html"
echo ""
echo "⚠️  Note: You may see a security warning in your browser."
echo "    Click 'Advanced' > 'Proceed to localhost (unsafe)' to continue."
echo ""

# Start the server
npx vite --config config/vite.config.optimized.js --port 3000 --host