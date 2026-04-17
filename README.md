# Code Engine Repository

Backend service for code execution using Judge0 API.

## Features
- Code execution with multiple language support
- Test case evaluation
- Real-time execution status tracking
- Error handling and logging

## Tech Stack
- Node.js with Express
- Judge0 API integration
- Winston logging
- MongoDB for execution history

## Setup
```bash
# Clone repository
git clone https://github.com/Pooja-S-2006/code-engine.git

# Install dependencies
npm install

# Configure environment
cp .env.example .env

# Start development server
npm run dev
```

## API Endpoints
- `POST /api/execute` - Execute code
- `POST /api/run-tests` - Run test cases
- `GET /api/languages` - Get supported languages
- `GET /api/status/:id` - Get execution status

## Environment Variables
```env
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=your_rapidapi_key
JUDGE0_API_HOST=judge0-ce.p.rapidapi.com
PORT=3001
NODE_ENV=development
```
