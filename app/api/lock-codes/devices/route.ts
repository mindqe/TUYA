import { NextRequest, NextResponse } from 'next/server';
import { tuyaLockClient } from '@/lib/tuya-client';

// Initialize the client
let clientInitialized = false;

async function ensureClientInitialized() {
  if (!clientInitialized) {
    await tuyaLockClient.initialize();
    clientInitialized = true;
  }
}

export async function GET(request: NextRequest) {
  try {
    await ensureClientInitialized();
    
    // Get all devices
    const devices = await tuyaLockClient.getDevices();
    
    // Filter for smart lock devices only
    const lockDevices = devices.filter(device => 
      device.category === 'mj' || // Smart lock category
      device.product_name?.toLowerCase().includes('lock') ||
      device.product_name?.toLowerCase().includes('door')
    );

    return NextResponse.json({ 
      success: true, 
      data: lockDevices
    });

  } catch (error) {
    console.error('❌ Error getting devices:', error);
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get devices' 
      },
      { status: 500 }
    );
  }
}
