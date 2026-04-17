const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');
const { executeCode, getSubmissionStatus } = require('./services/judge0Service');
const logger = require('./utils/logger');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Routes
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.get('/api/languages', async (req, res) => {
  try {
    const response = await axios.get(`${process.env.JUDGE0_API_URL}/languages`, {
      headers: {
        'X-RapidAPI-Key': process.env.JUDGE0_API_KEY,
        'X-RapidAPI-Host': process.env.JUDGE0_API_HOST
      }
    });
    
    res.json(response.data);
  } catch (error) {
    logger.error('Error fetching languages:', error);
    res.status(500).json({ error: 'Failed to fetch languages' });
  }
});

app.post('/api/execute', async (req, res) => {
  try {
    const { source_code, language_id, stdin, expected_output } = req.body;
    
    if (!source_code || !language_id) {
      return res.status(400).json({ 
        error: 'source_code and language_id are required' 
      });
    }

    // Submit code for execution
    const submission = await executeCode({
      source_code,
      language_id,
      stdin: stdin || '',
      expected_output: expected_output || ''
    });

    logger.info(`Code submitted: ${submission.token}`);

    // Poll for completion
    let result;
    let attempts = 0;
    const maxAttempts = 20;

    do {
      await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
      result = await getSubmissionStatus(submission.token);
      attempts++;
    } while (
      result.status.id <= 2 && // Processing or Pending
      attempts < maxAttempts
    );

    if (attempts >= maxAttempts) {
      return res.status(408).json({ 
        error: 'Execution timeout' 
      });
    }

    res.json({
      token: submission.token,
      status: result.status,
      stdout: result.stdout,
      stderr: result.stderr,
      compile_output: result.compile_output,
      time: result.time,
      memory: result.memory
    });

  } catch (error) {
    logger.error('Execution error:', error);
    res.status(500).json({ 
      error: 'Code execution failed',
      details: error.message 
    });
  }
});

app.post('/api/run-tests', async (req, res) => {
  try {
    const { source_code, language_id, test_cases } = req.body;
    
    if (!source_code || !language_id || !test_cases) {
      return res.status(400).json({ 
        error: 'source_code, language_id, and test_cases are required' 
      });
    }

    const results = [];
    
    // Run each test case
    for (let i = 0; i < test_cases.length; i++) {
      const testCase = test_cases[i];
      
      try {
        const submission = await executeCode({
          source_code,
          language_id,
          stdin: testCase.input || '',
          expected_output: testCase.expected_output || ''
        });

        // Poll for completion
        let result;
        let attempts = 0;
        const maxAttempts = 20;

        do {
          await new Promise(resolve => setTimeout(resolve, 1000));
          result = await getSubmissionStatus(submission.token);
          attempts++;
        } while (
          result.status.id <= 2 && 
          attempts < maxAttempts
        );

        if (attempts >= maxAttempts) {
          results.push({
            test_case: i + 1,
            status: 'timeout',
            passed: false,
            error: 'Execution timeout'
          });
          continue;
        }

        // Check if test passed
        const passed = result.status.id === 3 && // Accepted
                      result.stdout.trim() === (testCase.expected_output || '').trim();

        results.push({
          test_case: i + 1,
          status: result.status.description,
          passed,
          stdout: result.stdout,
          stderr: result.stderr,
          time: result.time,
          memory: result.memory
        });

      } catch (error) {
        results.push({
          test_case: i + 1,
          status: 'error',
          passed: false,
          error: error.message
        });
      }
    }

    const totalPassed = results.filter(r => r.passed).length;
    const totalTests = test_cases.length;

    res.json({
      summary: {
        total_tests: totalTests,
        passed: totalPassed,
        failed: totalTests - totalPassed,
        success_rate: (totalPassed / totalTests) * 100
      },
      results
    });

  } catch (error) {
    logger.error('Test execution error:', error);
    res.status(500).json({ 
      error: 'Test execution failed',
      details: error.message 
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
app.listen(PORT, () => {
  logger.info(`Code Engine server running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
