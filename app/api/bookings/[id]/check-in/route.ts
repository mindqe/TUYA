import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TuyaLockClient, ensureTuyaClientInitialized } from '@/lib/tuya-client';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const bookingId = params.id;
    const body = await request.json();
    const { userId } = body;

    // Get booking details
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        guest: true,
        room: true
      }
    });

    if (!booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    if (booking.status !== 'CONFIRMED') {
      return NextResponse.json(
        { error: 'Booking must be confirmed before check-in' },
        { status: 400 }
      );
    }

    // Update booking status
    const updatedBooking = await prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'CHECKED_IN' },
      include: {
        guest: true,
        room: true,
        lockCodes: true
      }
    });

    // Create door lock code if room has smart lock
    if (booking.room.lockDeviceId) {
      try {
        console.log('🔑 Checking in guest: Mindaugas Daugenas');
        
        // Use singleton initializer to ensure consistent authentication
        const client = await ensureTuyaClientInitialized();
        
        const guestName = `${booking.guest.firstName} ${booking.guest.lastName}`;
        const lockCodeRequest = {
          deviceId: booking.room.lockDeviceId,
          guestName,
          roomNumber: booking.room.roomNumber,
          checkInTime: Math.floor(new Date(booking.checkInDate).getTime() / 1000),
          checkOutTime: Math.floor(new Date(booking.checkOutDate).getTime() / 1000),
          phone: booking.guest.phone
        };
        
        console.log('📝 Lock code request:', lockCodeRequest);
        
        const result = await client.checkInGuest(lockCodeRequest);

        if (result && result.password) {
          console.log('✅ Lock code created successfully:', result.password);
          // Save lock code to database
          await prisma.lockCode.create({
            data: {
              bookingId,
              deviceId: booking.room.lockDeviceId,
              code: result.password,
              startTime: booking.checkInDate,
              endTime: booking.checkOutDate,
              status: 'ACTIVE',
              createdBy: userId
            }
          });

          return NextResponse.json({
            ...updatedBooking,
            lockCode: result.password,
            lockCodeCreated: true
          });
        } else {
          console.error('Failed to create lock code');
          return NextResponse.json({
            ...updatedBooking,
            lockCodeCreated: false,
            lockError: 'Failed to create door lock code'
          });
        }
      } catch (lockError) {
        console.error('Error creating lock code:', lockError);
        return NextResponse.json({
          ...updatedBooking,
          lockCodeCreated: false,
          lockError: 'Failed to create door lock code'
        });
      }
    }

    return NextResponse.json(updatedBooking);
  } catch (error) {
    console.error('Error during check-in:', error);
    return NextResponse.json(
      { error: 'Failed to check in guest' },
      { status: 500 }
    );
  }
}
