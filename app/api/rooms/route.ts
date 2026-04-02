import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const rooms = await prisma.room.findMany({
      include: {
        beds: true,
        _count: {
          select: {
            bookings: {
              where: {
                status: {
                  in: ['CONFIRMED', 'CHECKED_IN']
                }
              }
            }
          }
        }
      },
      orderBy: {
        roomNumber: 'asc'
      }
    });

    return NextResponse.json(rooms);
  } catch (error) {
    console.error('Error fetching rooms:', error);
    return NextResponse.json(
      { error: 'Failed to fetch rooms' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      roomNumber,
      type,
      capacity,
      pricePerNight,
      description,
      lockDeviceId
    } = body;

    const room = await prisma.room.create({
      data: {
        roomNumber,
        type,
        capacity,
        pricePerNight,
        description,
        lockDeviceId
      },
      include: {
        beds: true
      }
    });

    // Create beds based on capacity
    const beds = [];
    for (let i = 1; i <= capacity; i++) {
      const bed = await prisma.bed.create({
        data: {
          bedNumber: i.toString(),
          roomId: room.id
        }
      });
      beds.push(bed);
    }

    return NextResponse.json({ ...room, beds }, { status: 201 });
  } catch (error) {
    console.error('Error creating room:', error);
    return NextResponse.json(
      { error: 'Failed to create room' },
      { status: 500 }
    );
  }
}
