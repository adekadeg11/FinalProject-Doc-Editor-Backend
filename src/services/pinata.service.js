const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const PINATA_API_KEY = process.env.PINATA_API_KEY;
const PINATA_SECRET_API_KEY = process.env.PINATA_SECRET_API_KEY;

async function uploadToPinata(content, fileName = 'document.txt') {
  const tempDir = path.join(__dirname, '../../temp'); // Just the directory
  const tempPath = path.join(tempDir, fileName);      // Full file path

  // ✅ Ensure the directory exists
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }

  // ✅ Write content to a file
  fs.writeFileSync(tempPath, content);

  const formData = new FormData();
  formData.append('file', fs.createReadStream(tempPath));

  const response = await axios.post('https://api.pinata.cloud/pinning/pinFileToIPFS', formData, {
    maxContentLength: Infinity,
    headers: {
      ...formData.getHeaders(),
      pinata_api_key: PINATA_API_KEY,
      pinata_secret_api_key: PINATA_SECRET_API_KEY,
    },
  });

  // ✅ Clean up
  fs.unlinkSync(tempPath);

  return response.data.IpfsHash;
}

async function fetchFromIPFS(ipfsHash) {
  try {
    const url = `https://gateway.pinata.cloud/ipfs/${ipfsHash}`;
    const response = await axios.get(url, { responseType: 'text' });
    return response.data;
  } catch (error) {
    throw new Error(`Failed to fetch from IPFS: ${error.message}`);
  }
}

module.exports = { uploadToPinata, fetchFromIPFS, };
