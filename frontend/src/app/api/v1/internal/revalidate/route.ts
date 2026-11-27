import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';

export async function POST(request: Request) {
  try {
    const secret = request.headers.get('x-revalidate-secret');
    const expectedSecret = process.env.INTERNAL_REVALIDATION_SECRET || 'your_revalidate_shared_secret';

    if (secret !== expectedSecret) {
      return NextResponse.json({ success: false, message: 'Invalid revalidation secret' }, { status: 401 });
    }

    const body = await request.json();
    const paths: string[] = body.paths || ['/'];

    for (const path of paths) {
      revalidatePath(path);
    }

    return NextResponse.json({
      success: true,
      revalidated: true,
      paths,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
