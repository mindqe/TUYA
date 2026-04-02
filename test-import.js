// Simple test to verify the OpenAPI import works
async function testImport() {
  try {
    console.log('Testing OpenAPI import...');
    
    // Try dynamic import
    const { OpenAPI } = await import('@tuyapi/openapi');
    console.log('✅ Dynamic import successful');
    
    // Test constructor
    const api = new OpenAPI({
      key: 'test-key',
      secret: 'test-secret',
      schema: 'https://openapi.tuyaeu.com',
      region: 'eu',
      handleToken: false
    });
    console.log('✅ Constructor successful');
    
    return true;
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    return false;
  }
}

// Run the test
testImport().then(success => {
  console.log(`Test ${success ? 'PASSED' : 'FAILED'}`);
  process.exit(success ? 0 : 1);
});
