const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const PINATA_API_KEY = process.env.PINATA_API_KEY;
const PINATA_SECRET_API_KEY = process.env.PINATA_SECRET_API_KEY;

async function uploadToPinata(content, fileName = 'document.txt') {
  const formData = new FormData();
  const tempPath = path.join(__dirname, '../../temp', fileName);

  fs.writeFileSync(tempPath, content);

  formData.append('file', fs.createReadStream(tempPath));

  const response = await axios.post('https://api.pinata.cloud/pinning/pinFileToIPFS', formData, {
    maxContentLength: Infinity,
    headers: {
      ...formData.getHeaders(),
      pinata_api_key: PINATA_API_KEY,
      pinata_secret_api_key: PINATA_SECRET_API_KEY,
    },
  });

  fs.unlinkSync(tempPath); // Clean up temp file

  return response.data.IpfsHash;
}

module.exports = { uploadToPinata };
