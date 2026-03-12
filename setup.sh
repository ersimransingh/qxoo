#!/bin/bash

echo "🚀 Setting up Qxoo URL Shortener..."
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "❌ .env file not found!"
    echo "Please create a .env file based on .env.template"
    echo ""
    echo "cp .env.template .env"
    echo ""
    echo "Then edit .env with your database credentials."
    exit 1
fi

echo "📦 Installing dependencies..."
npm install

echo ""
echo "🔧 Generating Prisma client..."
npx prisma generate

echo ""
echo "🗄️  Pushing database schema..."
npx prisma db push

echo ""
echo "✅ Setup complete!"
echo ""
echo "To start the development server:"
echo "  npm run dev"
echo ""
echo "Your app will be available at: http://localhost:3000"
