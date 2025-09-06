const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testAPI() {
    console.log('🧪 Testing IFSC Service API...\n');

    try {
        // Test 1: Health check
        console.log('1. Testing health endpoint...');
        const healthResponse = await axios.get(`${BASE_URL}/health`);
        console.log('✅ Health check passed:', healthResponse.data);
        console.log('');

        // Test 2: API info
        console.log('2. Testing API info endpoint...');
        const infoResponse = await axios.get(`${BASE_URL}/api/ifsc`);
        console.log('✅ API info retrieved:', infoResponse.data.service);
        console.log('');

        // Test 3: Valid IFSC code
        console.log('3. Testing valid IFSC code (HDFC0001234)...');
        try {
            const ifscResponse = await axios.get(`${BASE_URL}/api/ifsc/HDFC0001234`);
            console.log('✅ Valid IFSC response:', {
                success: ifscResponse.data.success,
                ifsc: ifscResponse.data.data?.ifsc,
                bank: ifscResponse.data.data?.bank
            });
        } catch (error) {
            if (error.response?.status === 404) {
                console.log('ℹ️ IFSC not found (expected for test code)');
            } else {
                console.log('❌ Error:', error.response?.data || error.message);
            }
        }
        console.log('');

        // Test 4: Invalid IFSC format
        console.log('4. Testing invalid IFSC format...');
        try {
            await axios.get(`${BASE_URL}/api/ifsc/INVALID123`);
        } catch (error) {
            if (error.response?.status === 400) {
                console.log('✅ Invalid format correctly rejected:', error.response.data.error);
            } else {
                console.log('❌ Unexpected error:', error.response?.data || error.message);
            }
        }
        console.log('');

        console.log('🎉 API testing completed!');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        if (error.code === 'ECONNREFUSED') {
            console.log('💡 Make sure the server is running on port 3000');
        }
    }
}

// Run tests
testAPI();
