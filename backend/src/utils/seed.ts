import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/database.js';
import {
  AdminUser,
  Counter,
  SiteSettings,
  PaymentMethod,
  HomePageContent,
  Package
} from '../models/index.js';

dotenv.config();

export const seedDatabase = async (): Promise<void> => {
  try {
    await connectDatabase();
    console.log('[Seeder] Starting database seeding...');

    // 1. Seed Admin User
    const existingAdmin = await AdminUser.findOne({ email: 'admin@weddingfilmography.com' });
    if (!existingAdmin) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('SuperSecretAdminPassword#2026', salt);
      await AdminUser.create({
        email: 'admin@weddingfilmography.com',
        password_hash: hashedPassword,
        role: 'admin'
      });
      console.log('  -> Default Admin created (admin@weddingfilmography.com / SuperSecretAdminPassword#2026)');
    } else {
      console.log('  -> Admin user already exists, skipping.');
    }

    // 1b. Seed User Admin (pitolvai@gmail.com)
    const existingPitolAdmin = await AdminUser.findOne({ email: 'pitolvai@gmail.com' });
    if (!existingPitolAdmin) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('12345678', salt);
      await AdminUser.create({
        email: 'pitolvai@gmail.com',
        password_hash: hashedPassword,
        role: 'admin'
      });
      console.log('  -> Pitol Admin created (pitolvai@gmail.com / 12345678)');
    }

    // 1c. Seed Studio Admin (biyebuzz@gmail.com)
    const existingBiyeBuzzAdmin = await AdminUser.findOne({ email: 'biyebuzz@gmail.com' });
    if (!existingBiyeBuzzAdmin) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('BIYEBUZZ@45', salt);
      await AdminUser.create({
        email: 'biyebuzz@gmail.com',
        password_hash: hashedPassword,
        role: 'admin'
      });
      console.log('  -> BiyeBuzz Admin created (biyebuzz@gmail.com / BIYEBUZZ@45)');
    }

    // 2. Seed Atomic Counter for Order ID
    const existingCounter = await Counter.findById('order_id');
    if (!existingCounter) {
      await Counter.create({
        _id: 'order_id',
        seq: 0
      });
      console.log('  -> Atomic Order ID counter initialized at 0.');
    } else {
      console.log('  -> Order ID counter already exists, skipping.');
    }

    // 3. Seed Default Payment Methods
    const existingPaymentMethods = await PaymentMethod.countDocuments();
    if (existingPaymentMethods === 0) {
      await PaymentMethod.create([
        {
          method_name: 'bKash Merchant',
          account_number: '01711002233',
          account_name: 'Wedding Filmography Ltd',
          instructions: 'Go to bKash App > Make Payment > Enter Counter 1.',
          is_enabled: true,
          sort_order: 1
        },
        {
          method_name: 'City Bank Account',
          account_number: '1102938475001',
          account_name: 'Wedding Filmography Ltd',
          bank_name: 'The City Bank Limited',
          branch: 'Dhanmondi Branch',
          routing_number: '225271822',
          instructions: 'Transfer via BEFTN or NPSB and write client name in remarks.',
          is_enabled: true,
          sort_order: 2
        }
      ]);
      console.log('  -> Default payment methods seeded (bKash & City Bank).');
    } else {
      console.log('  -> Payment methods already exist, skipping.');
    }

    // 4. Seed Default Site Settings
    const existingSettings = await SiteSettings.findOne();
    if (!existingSettings) {
      await SiteSettings.create({
        phone: '+8801711002233',
        email: 'bookings@weddingfilmography.com',
        address: 'House 12, Road 4, Dhanmondi, Dhaka 1209, Bangladesh',
        whatsapp_number: '+8801711002233',
        social_links: {
          facebook: 'https://facebook.com/weddingfilmography',
          instagram: 'https://instagram.com/weddingfilmography',
          youtube: 'https://youtube.com/@weddingfilmography',
          tiktok: 'https://tiktok.com/@weddingfilmography'
        },
        logo_key: 'branding/logo.png',
        brand_colours: {
          primary: '#0D0D0D',
          secondary: '#D4AF37'
        },
        smtp_config: {
          provider: 'resend',
          api_key: 're_placeholder_api_key',
          from_name: 'Wedding Filmography',
          from_email: 'bookings@weddingfilmography.com'
        },
        seasons: [
          {
            name: 'Winter Peak Season',
            start_mmdd: '11-01',
            end_mmdd: '02-28'
          },
          {
            name: 'Regular Season',
            start_mmdd: '03-01',
            end_mmdd: '10-31'
          }
        ],
        google_map_embed: ''
      });
      console.log('  -> Default site settings configured.');
    } else {
      console.log('  -> Site settings already exist, skipping.');
    }

    // 5. Seed Initial Home Content
    const existingHomeContent = await HomePageContent.findOne();
    if (!existingHomeContent) {
      await HomePageContent.create({
        slider_videos: [
          {
            youtube_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            youtube_id: 'dQw4w9WgXcQ',
            sort_order: 1
          }
        ],
        intro_heading: 'Capturing Timeless Love Stories',
        intro_text: 'We craft cinematic wedding films and photography that preserve your most treasured emotions.',
        featured_items: [],
        cta_book_label: 'Book Your Date',
        cta_packages_label: 'Explore Packages',
        cta_book_visible: true,
        cta_packages_visible: true
      });
      console.log('  -> Default homepage content seeded.');
    }

    // 6. Seed Complete 16 Wedding Packages (12 Core + 4 Ultra-Luxury > 80k)
    await Package.deleteMany({}); // Refresh packages with the exact 16 suite
    const packagesData = [
      {
        name: 'Wedding Photography',
        type: 'Photography',
        price: new mongoose.Types.Decimal128('6000'),
        original_price: new mongoose.Types.Decimal128('8000'),
        advance_amount: new mongoose.Types.Decimal128('2000'),
        team_size: 1,
        video_length: 'N/A',
        edited_photos: 100,
        inclusions: '1 Photographer\nTime Duration (5 Hours)\nUnlimited Shoot\n100 Copy Special Edit\n1 Beautiful Album\nDelivery Time 25-35 Days\nAll Photos Submitted In Google Drive & Pendrive\nDay Shift 12-5pm & Night Shift 6-11pm',
        cover_image: '/images/packages/pkg-wedding-photography.jpg',
        sort_order: 1
      },
      {
        name: 'Wedding Cinematography',
        type: 'Cinematography',
        price: new mongoose.Types.Decimal128('6000'),
        original_price: new mongoose.Types.Decimal128('8000'),
        advance_amount: new mongoose.Types.Decimal128('2000'),
        team_size: 1,
        video_length: '1 Trailer, 1 Full Video & 1 Reel',
        edited_photos: 0,
        inclusions: '1 Cinematographer\nTime Duration (5 Hours)\nUnlimited Shoot\n1 Trailer, 1 Full Video & 1 Reel\nDelivery Time 25-35 Days\nAll Videos Submitted In Google Drive & Pendrive\nDay Shift 12-5pm & Night Shift 6-11pm',
        cover_image: '/images/packages/pkg-wedding-cinematography.jpg',
        sort_order: 2
      },
      {
        name: 'Senior Photographer',
        type: 'Photography',
        price: new mongoose.Types.Decimal128('8000'),
        original_price: new mongoose.Types.Decimal128('10000'),
        advance_amount: new mongoose.Types.Decimal128('3000'),
        team_size: 1,
        video_length: 'N/A',
        edited_photos: 150,
        inclusions: '1 Senior Photographer\nTime Duration (5 Hours)\nUnlimited Shoot\n150 Copy Special Edit\nPremium Color Grading\n1 Beautiful Album\nDelivery Time 25-35 Days\nAll Photos Submitted In Google Drive & Pendrive\nDay Shift 12-5pm & Night Shift 6-11pm',
        cover_image: '/images/packages/pkg-senior-photographer.jpg',
        sort_order: 3
      },
      {
        name: 'Senior Cinematographer',
        type: 'Cinematography',
        price: new mongoose.Types.Decimal128('8000'),
        original_price: new mongoose.Types.Decimal128('10000'),
        advance_amount: new mongoose.Types.Decimal128('3000'),
        team_size: 1,
        video_length: '1 Cinematic Trailer, 1 Full Video & 1 Reel',
        edited_photos: 0,
        inclusions: '1 Senior Cinematographer\nTime Duration (5 Hours)\n1 Cinematic Trailer, 1 Full Video & 1 Reel\nDelivery Time 25-35 Days\nAll Videos Submitted In Google Drive & Pendrive\nDay Shift 12-5pm & Night Shift 6-11pm',
        cover_image: '/images/packages/pkg-senior-cinematographer.jpg',
        sort_order: 4
      },
      {
        name: 'Photography & Cinematography',
        type: 'Combined',
        price: new mongoose.Types.Decimal128('10000'),
        original_price: new mongoose.Types.Decimal128('12000'),
        advance_amount: new mongoose.Types.Decimal128('3500'),
        team_size: 2,
        video_length: '1 Trailer, 1 Full Video & 1 Reel',
        edited_photos: 100,
        inclusions: '1 Photographer\n1 Cinematographer\nTime Duration (5 Hours) & Unlimited Shoot\n100 Copy Special Edit\n1 Trailer, 1 Full Video & 1 Reel\n1 Beautiful Album\nDelivery Time 25-35 Days\nAll Photo & Video Submitted In Google Drive & Pendrive\nDay Shift 12-5pm & Night Shift 6-11pm',
        cover_image: '/images/packages/pkg-photography-cinematography.jpg',
        sort_order: 5
      },
      {
        name: '2 Photographers + 1 Cinematographer',
        type: 'Combined',
        price: new mongoose.Types.Decimal128('16000'),
        original_price: new mongoose.Types.Decimal128('20000'),
        advance_amount: new mongoose.Types.Decimal128('5000'),
        team_size: 3,
        video_length: '1 Trailer, 1 Full Video & 1 Reel',
        edited_photos: 150,
        inclusions: '2 Photographers\n1 Cinematographer\nTime Duration (5 Hours) & Unlimited Shoot\n150 Copy Special Edit\n1 Trailer, 1 Full Video & 1 Reel\n1 Beautiful Album\nDelivery Time 25-35 Days\nAll Photo & Video Submitted In Google Drive & Pendrive\nDay Shift 12-5pm & Night Shift 6-11pm',
        cover_image: '/images/packages/pkg-2photo-1cinema.jpg',
        sort_order: 6
      },
      {
        name: '1 Photographer + 2 Cinematographers',
        type: 'Combined',
        price: new mongoose.Types.Decimal128('18000'),
        original_price: new mongoose.Types.Decimal128('22000'),
        advance_amount: new mongoose.Types.Decimal128('6000'),
        team_size: 3,
        video_length: '1 Trailer, 1 Full Video & 1 Reel',
        edited_photos: 100,
        inclusions: '1 Photographer\n2 Cinematographers (Multi-Angle)\nTime Duration (5 Hours) & Unlimited Shoot\n100 Copy Special Edit\n1 Trailer, 1 Full Video & 1 Reel\n1 Beautiful Album\nDelivery Time 25-35 Days\nAll Photo & Video Submitted In Google Drive & Pendrive\nDay Shift 12-5pm & Night Shift 6-11pm',
        cover_image: '/images/packages/pkg-1photo-2cinema.jpg',
        sort_order: 7
      },
      {
        name: 'Senior Photo + Senior Cinema',
        type: 'Combined',
        price: new mongoose.Types.Decimal128('25000'),
        original_price: new mongoose.Types.Decimal128('30000'),
        advance_amount: new mongoose.Types.Decimal128('8000'),
        team_size: 2,
        video_length: '1 Trailer, 1 Full Video & 1 Reel',
        edited_photos: 200,
        inclusions: '1 Senior Photographer\n1 Senior Cinematographer\nTime Duration (6 Hours) & Unlimited Shoot\n200 Copy Special Edit\n1 Trailer, 1 Full Video & 1 Reel\nDrone Shoot\n1 Beautiful Album\nDelivery Time 30-40 Days\nAll Photo & Video Submitted In Google Drive & Pendrive\nDay Shift 12-5pm & Night Shift 6-11pm',
        cover_image: '/images/packages/pkg-senior-photo-cinema.jpg',
        sort_order: 8
      },
      {
        name: 'Silver Package',
        type: 'Combined',
        price: new mongoose.Types.Decimal128('32000'),
        original_price: new mongoose.Types.Decimal128('40000'),
        advance_amount: new mongoose.Types.Decimal128('10000'),
        team_size: 4,
        video_length: '1 Trailer, 1 Full Video & 1 Reel',
        edited_photos: 250,
        inclusions: '1 Senior Photographer + 1 Photographer\n1 Senior Cinematographer + 1 Cinematographer\nTime Duration (6 Hours) & Unlimited Shoot\n250 Copy Special Edit\n1 Trailer, 1 Full Video & 1 Reel\nDrone Shoot\n1 Beautiful Album\nDelivery Time 30-40 Days\nAll Photo & Video Submitted In Google Drive & Pendrive\nDay Shift 12-5pm & Night Shift 6-11pm',
        cover_image: '/images/packages/pkg-silver-package.jpg',
        sort_order: 9
      },
      {
        name: 'Gold Package',
        type: 'Combined',
        price: new mongoose.Types.Decimal128('45000'),
        original_price: new mongoose.Types.Decimal128('55000'),
        advance_amount: new mongoose.Types.Decimal128('15000'),
        team_size: 4,
        video_length: '1 Trailer, 1 Full Video & 1 Reel',
        edited_photos: 300,
        inclusions: '1 Senior Photographer + 1 Photographer\n1 Senior Cinematographer + 1 Cinematographer\nTime Duration (8 Hours) & Unlimited Shoot\n300 Copy Special Edit\n1 Trailer, 1 Full Video & 1 Reel\nDrone Shoot\n1 Cover Album (20 Page)\nDelivery Time 30-40 Days\nAll Photo & Video Submitted In Google Drive & Pendrive\nDay Shift 12-5pm & Night Shift 6-11pm',
        cover_image: '/images/packages/pkg-gold-package.jpg',
        sort_order: 10
      },
      {
        name: 'Platinum Package',
        type: 'Combined',
        price: new mongoose.Types.Decimal128('60000'),
        original_price: new mongoose.Types.Decimal128('72000'),
        advance_amount: new mongoose.Types.Decimal128('20000'),
        team_size: 6,
        video_length: '1 Trailer, 1 Full Video & 1 Reel',
        edited_photos: 400,
        inclusions: '2 Senior Photographers + 1 Photographer\n2 Senior Cinematographers + 1 Cinematographer\nTime Duration (10 Hours) & Unlimited Shoot\n400 Copy Special Edit\n1 Trailer, 1 Full Video & 1 Reel\nDrone Shoot\n1 Premium Album (30 Page)\nDelivery Time 35-45 Days\nAll Photo & Video Submitted In Google Drive & Pendrive\nDay Shift 12-5pm & Night Shift 6-11pm',
        cover_image: '/images/packages/pkg-platinum-package.jpg',
        sort_order: 11
      },
      {
        name: 'Royal Package',
        type: 'Combined',
        price: new mongoose.Types.Decimal128('80000'),
        original_price: new mongoose.Types.Decimal128('95000'),
        advance_amount: new mongoose.Types.Decimal128('25000'),
        team_size: 8,
        video_length: '1 Trailer, 1 Full Video & 1 Reel',
        edited_photos: 500,
        inclusions: 'Chief Photographer + 2 Senior + 1 Photographer\nChief Cinematographer + 2 Senior + 1 Cinematographer\nFull Day (12 Hours) & Unlimited Shoot\n500 Copy Special Edit\n1 Trailer, 1 Full Video & 1 Reel\nDrone Shoot With Rider\n2 Premium Albums (30 Page)\nDelivery Time 35-45 Days\nAll Photo & Video Submitted In Google Drive & Pendrive\nDay Shift 12-5pm & Night Shift 6-11pm',
        cover_image: '/images/packages/pkg-royal-package.jpg',
        sort_order: 12
      },

      // ========================================================
      // 4 New Ultra-Luxury Packages (> 80k) Matching Studio Scale
      // ========================================================
      {
        name: 'Imperial Signature Package',
        type: 'Combined',
        price: new mongoose.Types.Decimal128('95000'),
        original_price: new mongoose.Types.Decimal128('115000'),
        advance_amount: new mongoose.Types.Decimal128('30000'),
        team_size: 8,
        video_length: '1 Cinematic Teaser (60s), 1 Master Film (20m) & 3 Reels',
        edited_photos: 650,
        inclusions: 'Chief Photographer + 3 Senior Photographers\nChief Cinematographer + 3 Senior Cinematographers\nFull Day (14 Hours) & Unlimited Cinematic Shoot\n650 Copy Special Skin Retouch & Magazine Grading\n1 Cinematic Teaser, 1 Master Wedding Film & 3 Signature Reels\nDual 4K Drone Shoot (FPV Indoor + High Altitude Aerial)\n2 Luxury Leather-Bound Flush-Mount Albums (35 Page) + 2 Mini Gift Albums\nComplimentary Pre-Wedding / Couple Session (3 Hours)\nFast-Track Delivery (25-30 Days) in Custom Crystal Boxed Pendrive & Cloud Archive',
        cover_image: '/images/packages/pkg-royal-package.jpg',
        sort_order: 13
      },
      {
        name: 'Grand Royal Luxe Package',
        type: 'Combined',
        price: new mongoose.Types.Decimal128('120000'),
        original_price: new mongoose.Types.Decimal128('145000'),
        advance_amount: new mongoose.Types.Decimal128('40000'),
        team_size: 9,
        video_length: '1 Same-Day Teaser, 1 Extended Documentary (30m) & 5 Reels',
        edited_photos: 800,
        inclusions: '2 Chief Directors + 3 Senior Photographers + 3 Senior Cinematographers + 1 Live Production Lead\nMulti-Event / Extended Full Day (16 Hours Coverage)\n800 Copy Special High-Fashion Edit & Magazine Color Grading\n1 Same-Day Teaser (delivered within 24 Hours for reception display)\n1 Signature Feature Film (30 Min) & 5 Reels\nAdvanced Multi-Drone Coverage With Dedicated Rider\n3 Acrylic Glass Cover Premium Albums (40 Page) + 2 Parent Albums\nPre-Wedding Couple Love Story Shoot with Full Teaser Included\nPriority VIP Delivery (20-25 Days) on 1TB Fast Portable SSD',
        cover_image: '/images/packages/pkg-platinum-package.jpg',
        sort_order: 14
      },
      {
        name: 'Crown Heritage 2-Day Extravaganza',
        type: 'Combined',
        price: new mongoose.Types.Decimal128('150000'),
        original_price: new mongoose.Types.Decimal128('180000'),
        advance_amount: new mongoose.Types.Decimal128('50000'),
        team_size: 10,
        video_length: '2 Event Highlight Films, 1 Documentary Movie (45m) & 6 Reels',
        edited_photos: 1000,
        inclusions: 'Comprehensive 2-Day Complete Coverage (e.g., Gaye Holud / Sangeet + Wedding / Reception)\nFull Dedicated Elite Crew (Chief + 4 Senior Photographers, Chief + 4 Senior Cinematographers)\nDuration: 2 Full Days (8 Hours + 10 Hours)\n1,000+ Copy Special Color Graded & Skin Retouched Master Stills\n2 Event Teasers, 2 Full Wedding Films & 6 Cinematic Reels\nContinuous 4K Dual Drone Filming Across Both Days\n4 Premium Velvet/Leather Luxury Albums (40 Page) + 2 Pocket Albums\nOutdoor Concept Story Shoot Included\nExpress 48-Hour Highlight Teaser for Social Media Release',
        cover_image: '/images/packages/pkg-gold-package.jpg',
        sort_order: 15
      },
      {
        name: 'Monarch Presidential 3-Day Symphony',
        type: 'Combined',
        price: new mongoose.Types.Decimal128('195000'),
        original_price: new mongoose.Types.Decimal128('240000'),
        advance_amount: new mongoose.Types.Decimal128('65000'),
        team_size: 12,
        video_length: 'Full-Feature 60min Cinema Movie, 3 Highlight Films & 10 Reels',
        edited_photos: 1500,
        inclusions: 'Complete 3-Day Wedding Symphony (Engagement / Mehendi + Wedding Ceremony + Grand Reception)\nMaster Chief Creative Crew (Head Creative Directors, 5 Senior Photographers, 5 Senior Cinematographers, 2 Drone Pilots)\n3 Full Days Unlimited Coverage\n1,500+ Magazine Quality Master Retouched Stills\nFull-Feature Cinematic Film (60 Min) + 3 Event Highlights + 10 Signature Reels\nDual 4K Drone + Gimbal Rigging + Crane & Slider Production Setup\n5 Custom Luxury Wooden Boxed Velvet Albums (50 Page)\nFull Raw Footage & High-Res Raw Archive Delivered on 1TB Samsung Portable SSD\nLive Video Projection Setup for Grand Reception Hall\nDedicated Senior Art Director & VIP 20-Day Express Delivery',
        cover_image: '/images/packages/pkg-royal-package.jpg',
        sort_order: 16
      }
    ];

    await Package.insertMany(packagesData);
    console.log(`  -> Successfully seeded all ${packagesData.length} wedding packages (12 Core + 4 Ultra-Luxury)!`);

    console.log('[Seeder] All initial data successfully seeded!');
    process.exit(0);
  } catch (error) {
    console.error('[Seeder] Error seeding database:', error);
    process.exit(1);
  }
};

if (process.argv[1] && process.argv[1].endsWith('seed.ts')) {
  seedDatabase();
}
