const axios = require('axios');
const logger = require('../utils/logger');

const JUDGE0_API_URL = process.env.JUDGE0_API_URL || 'https://judge0-ce.p.rapidapi.com';
const JUDGE0_API_KEY = process.env.JUDGE0_API_KEY;
const JUDGE0_API_HOST = process.env.JUDGE0_API_HOST || 'judge0-ce.p.rapidapi.com';

if (!JUDGE0_API_KEY) {
  logger.warn('JUDGE0_API_KEY not set. Please set it in your environment variables.');
}

const axiosConfig = {
  headers: {
    'X-RapidAPI-Key': JUDGE0_API_KEY,
    'X-RapidAPI-Host': JUDGE0_API_HOST,
    'Content-Type': 'application/json'
  },
  timeout: 30000 // 30 seconds timeout
};

/**
 * Submit code for execution to Judge0 API
 * @param {Object} submissionData - Code submission data
 * @param {string} submissionData.source_code - The source code to execute
 * @param {number} submissionData.language_id - Language ID (1-94)
 * @param {string} submissionData.stdin - Standard input (optional)
 * @param {string} submissionData.expected_output - Expected output (optional)
 * @param {number} submissionData.cpu_time_limit - CPU time limit in seconds (default: 2)
 * @param {number} submissionData.memory_limit - Memory limit in bytes (default: 128MB)
 * @returns {Promise<Object>} Submission response with token
 */
async function executeCode(submissionData) {
  try {
    const defaultConfig = {
      cpu_time_limit: 2,
      memory_limit: 128000000, // 128MB
      enable_network: false
    };

    const submission = {
      ...defaultConfig,
      ...submissionData
    };

    logger.info(`Submitting code for language ${submission.language_id}`);

    const response = await axios.post(
      `${JUDGE0_API_URL}/submissions`,
      submission,
      axiosConfig
    );

    return response.data;

  } catch (error) {
    logger.error('Error submitting code:', error.response?.data || error.message);
    throw new Error('Failed to submit code to Judge0 API');
  }
}

/**
 * Get submission status and results
 * @param {string} token - Submission token
 * @returns {Promise<Object>} Submission status and results
 */
async function getSubmissionStatus(token) {
  try {
    const response = await axios.get(
      `${JUDGE0_API_URL}/submissions/${token}`,
      axiosConfig
    );

    return response.data;

  } catch (error) {
    logger.error('Error getting submission status:', error.response?.data || error.message);
    throw new Error('Failed to get submission status from Judge0 API');
  }
}

/**
 * Get list of supported languages
 * @returns {Promise<Array>} Array of supported languages
 */
async function getSupportedLanguages() {
  try {
    const response = await axios.get(
      `${JUDGE0_API_URL}/languages`,
      axiosConfig
    );

    return response.data;

  } catch (error) {
    logger.error('Error fetching languages:', error.response?.data || error.message);
    throw new Error('Failed to fetch supported languages');
  }
}

/**
 * Get system information
 * @returns {Promise<Object>} System information
 */
async function getSystemInfo() {
  try {
    const response = await axios.get(
      `${JUDGE0_API_URL}/system`,
      axiosConfig
    );

    return response.data;

  } catch (error) {
    logger.error('Error getting system info:', error.response?.data || error.message);
    throw new Error('Failed to get system information');
  }
}

/**
 * Get additional execution statistics
 * @param {string} token - Submission token
 * @returns {Promise<Object>} Additional statistics
 */
async function getSubmissionStatistics(token) {
  try {
    const response = await axios.get(
      `${JUDGE0_API_URL}/submissions/${token}/statistics`,
      axiosConfig
    );

    return response.data;

  } catch (error) {
    logger.error('Error getting submission statistics:', error.response?.data || error.message);
    throw new Error('Failed to get submission statistics');
  }
}

/**
 * Batch execute multiple submissions
 * @param {Array} submissions - Array of submission objects
 * @returns {Promise<Array>} Array of results
 */
async function batchExecute(submissions) {
  const results = [];
  
  for (const submission of submissions) {
    try {
      const result = await executeCode(submission);
      results.push({ success: true, ...result });
    } catch (error) {
      results.push({ success: false, error: error.message });
    }
  }

  return results;
}

/**
 * Validate submission data
 * @param {Object} data - Submission data to validate
 * @returns {Object} Validation result
 */
function validateSubmission(data) {
  const errors = [];

  if (!data.source_code || typeof data.source_code !== 'string') {
    errors.push('source_code is required and must be a string');
  }

  if (!data.language_id || typeof data.language_id !== 'number') {
    errors.push('language_id is required and must be a number');
  }

  if (data.stdin && typeof data.stdin !== 'string') {
    errors.push('stdin must be a string');
  }

  if (data.expected_output && typeof data.expected_output !== 'string') {
    errors.push('expected_output must be a string');
  }

  if (data.cpu_time_limit && (typeof data.cpu_time_limit !== 'number' || data.cpu_time_limit <= 0)) {
    errors.push('cpu_time_limit must be a positive number');
  }

  if (data.memory_limit && (typeof data.memory_limit !== 'number' || data.memory_limit <= 0)) {
    errors.push('memory_limit must be a positive number');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

module.exports = {
  executeCode,
  getSubmissionStatus,
  getSupportedLanguages,
  getSystemInfo,
  getSubmissionStatistics,
  batchExecute,
  validateSubmission
};
