import { NextRequest, NextResponse } from 'next/server';
import { ensureTuyaClientInitialized, LockCodeRequest } from '@/lib/tuya-client';

// Initialize the client using singleton pattern
async function ensureClientInitialized() {
  return await ensureTuyaClientInitialized();
}

export async function POST(request: NextRequest) {
  try {
    const client = await ensureClientInitialized();
    
    const body = await request.json();
    console.log('📝 Request body:', body);
    
    const { deviceId, guestName, roomNumber, checkInDate, checkOutDate, phone } = body;

    // Validate required fields
    if (!deviceId || !guestName || !roomNumber || !checkInDate || !checkOutDate) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Missing required fields: deviceId, guestName, roomNumber, checkInDate, checkOutDate' 
        },
        { status: 400 }
      );
    }

    // Convert dates to Unix timestamps - handle timezone properly
    // The date string includes timezone offset (+02:00), so we need to parse it correctly
    const checkInDateObj = new Date(checkInDate);
    const checkOutDateObj = new Date(checkOutDate);
    
    // Get Unix timestamps directly from the timezone-aware date
    const checkInTime = Math.floor(checkInDateObj.getTime() / 1000);
    const checkOutTime = Math.floor(checkOutDateObj.getTime() / 1000);

    // Debug logging
    console.log('📅 Date processing:', {
      originalCheckIn: checkInDate,
      originalCheckOut: checkOutDate,
      checkInDateObj: checkInDateObj.toString(),
      checkOutDateObj: checkOutDateObj.toString(),
      checkInTime,
      checkOutTime,
      checkInTimeDate: new Date(checkInTime * 1000),
      checkOutTimeDate: new Date(checkOutTime * 1000),
      now: new Date(),
      nowTimestamp: Math.floor(Date.now() / 1000),
      timezoneOffset: checkInDateObj.getTimezoneOffset(),
      checkInTimeLocal: new Date(checkInTime * 1000).toLocaleString(),
      checkOutTimeLocal: new Date(checkOutTime * 1000).toLocaleString()
    });

    // Validate timestamps (allow more flexibility for timezone issues)
    const now = Math.floor(Date.now() / 1000);
    const oneDayAgo = now - 86400; // Allow dates up to 1 day in the past for timezone issues
    
    if (checkInTime < oneDayAgo) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Check-in time cannot be more than 1 day in the past' 
        },
        { status: 400 }
      );
    }

    if (checkOutTime <= checkInTime) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Check-out time must be after check-in time' 
        },
        { status: 400 }
      );
    }

    // Create lock code request
    const lockCodeRequest: LockCodeRequest = {
      deviceId,
      guestName,
      roomNumber,
      checkInTime: checkInDate,
      checkOutTime: checkOutDate,
      phone: phone || undefined
    };

    // Check in guest
    const result = await client.checkInGuest(lockCodeRequest);

    return NextResponse.json({ 
      success: true, 
      data: {
        ...result,
        formattedDates: {
          checkIn: new Date(result.effectiveTime * 1000).toISOString(),
          checkOut: new Date(result.invalidTime * 1000).toISOString()
        },
        statusText: getStatusText(result.deliveryStatus)
      },
      message: `Lock code generated for ${guestName} in room ${roomNumber}`
    });

  } catch (error) {
    console.error('❌ Error checking in guest:', error);
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate lock code' 
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const client = await ensureClientInitialized();
    
    const { searchParams } = new URL(request.url);
    const deviceId = searchParams.get('deviceId');

    if (!deviceId) {
      return NextResponse.json(
        { 
          success: false,
          error: 'deviceId is required' 
        },
        { status: 400 }
      );
    }

    // Get active lock codes for the device
    const lockCodes = await client.getGuestAccessHistory(deviceId);

    return NextResponse.json({ 
      success: true, 
      data: lockCodes.map((code: any) => ({
        ...code,
        formattedDates: {
          checkIn: new Date(code.effectiveTime * 1000).toISOString(),
          checkOut: new Date(code.invalidTime * 1000).toISOString()
        },
        statusText: getStatusText(code.deliveryStatus)
      }))
    });

  } catch (error) {
    console.error('❌ Error getting lock codes:', error);
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get lock codes' 
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const client = await ensureClientInitialized();
    
    const { searchParams } = new URL(request.url);
    const deviceId = searchParams.get('deviceId');
    const passwordId = searchParams.get('passwordId');

    if (!deviceId || !passwordId) {
      return NextResponse.json(
        { 
          success: false,
          error: 'deviceId and passwordId are required' 
        },
        { status: 400 }
      );
    }

    // Check out guest (remove lock code)
    const success = await client.checkOutGuest(deviceId, parseInt(passwordId));

    if (success) {
      return NextResponse.json({ 
        success: true, 
        message: 'Guest checked out successfully - lock code removed'
      });
    } else {
      return NextResponse.json(
        { 
          success: false,
          error: 'Failed to remove lock code' 
        },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('❌ Error checking out guest:', error);
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to remove lock code' 
      },
      { status: 500 }
    );
  }
}

function getStatusText(deliveryStatus: number): string {
  const statusMap: Record<number, string> = {
    1: '⏳ Configuring...',
    2: '✅ Active',
    3: '❌ Failed',
    4: '⚠️ Already exists',
    5: '⚠️ Limit exceeded',
    6: '⚠️ Time overlap'
  };

  return statusMap[deliveryStatus] || '❓ Unknown';
}
