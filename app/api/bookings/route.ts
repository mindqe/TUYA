import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { tuyaLockService } from '@/lib/tuya-service';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    const bookings = await prisma.booking.findMany({
      where: status ? { status: status as any } : undefined,
      include: {
        guest: true,
        room: true,
        beds: {
          include: {
            bed: true
          }
        },
        lockCodes: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return NextResponse.json(bookings);
  } catch (error) {
    console.error('Error fetching bookings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch bookings' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      guestId,
      roomId,
      checkInDate,
      checkOutDate,
      bedIds,
      notes
    } = body;

    // Generate unique booking code
    const bookingCode = `BK${Date.now()}${Math.floor(Math.random() * 1000)}`;

    // Calculate total price
    const room = await prisma.room.findUnique({
      where: { id: roomId }
    });

    if (!room) {
      return NextResponse.json(
        { error: 'Room not found' },
        { status: 404 }
      );
    }

    const nights = Math.ceil(
      (new Date(checkOutDate).getTime() - new Date(checkInDate).getTime()) /
      (1000 * 60 * 60 * 24)
    );

    const totalPrice = room.pricePerNight * nights;

    const booking = await prisma.booking.create({
      data: {
        bookingCode,
        guestId,
        roomId,
        checkInDate: new Date(checkInDate),
        checkOutDate: new Date(checkOutDate),
        totalPrice,
        notes
      },
      include: {
        guest: true,
        room: true
      }
    });

    // Associate beds with booking
    if (bedIds && bedIds.length > 0) {
      const bedBookings = bedIds.map((bedId: string) => ({
        bookingId: booking.id,
        bedId
      }));

      await prisma.bedBooking.createMany({
        data: bedBookings
      });
    }

    return NextResponse.json(booking, { status: 201 });
  } catch (error) {
    console.error('Error creating booking:', error);
    return NextResponse.json(
      { error: 'Failed to create booking' },
      { status: 500 }
    );
  }
}
