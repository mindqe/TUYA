import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { tuyaLockService } from '@/lib/tuya-service';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const bookingId = params.id;

    // Get booking details
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        guest: true,
        room: true,
        lockCodes: true
      }
    });

    if (!booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    if (booking.status !== 'CHECKED_IN') {
      return NextResponse.json(
        { error: 'Guest must be checked in before check-out' },
        { status: 400 }
      );
    }

    // Update booking status
    const updatedBooking = await prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'CHECKED_OUT' },
      include: {
        guest: true,
        room: true,
        lockCodes: true
      }
    });

    // Revoke door lock codes if room has smart lock
    if (booking.room.lockDeviceId && tuyaLockService.isInitialized()) {
      try {
        for (const lockCode of booking.lockCodes) {
          if (lockCode.status === 'ACTIVE') {
            await tuyaLockService.deleteTemporaryCode(
              booking.room.lockDeviceId,
              lockCode.code
            );

            // Update lock code status in database
            await prisma.lockCode.update({
              where: { id: lockCode.id },
              data: { status: 'REVOKED' }
            });
          }
        }
      } catch (lockError) {
        console.error('Error revoking lock codes:', lockError);
        // Continue with check-out even if lock code revocation fails
      }
    }

    return NextResponse.json(updatedBooking);
  } catch (error) {
    console.error('Error during check-out:', error);
    return NextResponse.json(
      { error: 'Failed to check out guest' },
      { status: 500 }
    );
  }
}
