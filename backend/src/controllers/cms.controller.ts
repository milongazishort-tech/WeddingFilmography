import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import path from 'path';
import { Types } from 'mongoose';
import {
  Package,
  PortfolioItem,
  Testimonial,
  AboutContent,
  TeamMember,
  HomePageContent
} from '../models/index.js';
import { RevalidationService } from '../services/revalidation.service.js';
import { StorageService } from '../services/storage.service.js';
import { R2_CONFIG } from '../config/s3.js';
import { BadRequestError, NotFoundError } from '../utils/AppError.js';

function extractYoutubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      return parsed.pathname.slice(1).split('/')[0] || null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts[0] === 'embed' || parts[0] === 'shorts') {
        return parts[1] || null;
      }
    }
  } catch {
    // Fallback regex for raw or partial strings
  }
  const match = url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{6,})/);
  return match ? match[1] : null;
}

function normalizePackagePayload(body: any) {
  const payload: any = { ...body };

  if (payload.price !== undefined && payload.price !== null && payload.price !== '') {
    payload.price = Types.Decimal128.fromString(String(payload.price));
  }
  if (payload.advance_amount !== undefined && payload.advance_amount !== null && payload.advance_amount !== '') {
    payload.advance_amount = Types.Decimal128.fromString(String(payload.advance_amount));
  }
  if (payload.original_price !== undefined) {
    payload.original_price =
      payload.original_price !== null && payload.original_price !== ''
        ? Types.Decimal128.fromString(String(payload.original_price))
        : null;
  }
  if (Array.isArray(payload.inclusions)) {
    payload.inclusions = payload.inclusions.join('\n');
  }
  if (payload.season_prices && typeof payload.season_prices === 'object') {
    const converted: Record<string, Types.Decimal128> = {};
    for (const [k, v] of Object.entries(payload.season_prices)) {
      if (v !== null && v !== undefined && v !== '') {
        converted[k] = Types.Decimal128.fromString(String(v));
      }
    }
    payload.season_prices = converted;
  }
  return payload;
}

function normalizeImageKeyOrUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;

  try {
    const parsed = new URL(trimmed);
    // Google Images redirect / imgres link -> extract actual image URL
    if (parsed.hostname.includes('google.com')) {
      const imgUrl = parsed.searchParams.get('imgurl') || parsed.searchParams.get('url');
      if (imgUrl) return imgUrl;
    }
    // Google Drive share link -> direct view URL
    if (parsed.hostname.includes('drive.google.com')) {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      const id = fileMatch?.[1] || parsed.searchParams.get('id');
      if (id) return `https://drive.google.com/uc?export=view&id=${id}`;
    }
  } catch {
    // Not a full URL (e.g. R2 key or /images/... path) — keep as-is
  }

  return trimmed;
}

function normalizePortfolioPayload(body: any) {
  const payload: any = { ...body };
  if (payload.media_type) {
    payload.media_type = String(payload.media_type).toLowerCase();
  }
  if (payload.media_type === 'photo' && payload.image_key) {
    payload.image_key = normalizeImageKeyOrUrl(String(payload.image_key));
  }
  if (payload.media_type === 'video' && payload.youtube_url) {
    const extracted = extractYoutubeId(payload.youtube_url);
    if (!extracted) {
      throw new BadRequestError('Invalid YouTube URL. Could not extract video ID.');
    }
    payload.youtube_id = extracted;
  }
  return payload;
}

export class CmsController {
  // Packages CRUD
  public static async getPackages(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const packages = await Package.find().sort({ sort_order: 1 });
      res.json({ success: true, data: packages });
    } catch (err) {
      next(err);
    }
  }

  public static async createPackage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const payload = normalizePackagePayload(req.body);
      const pkg = await Package.create(payload);
      await RevalidationService.triggerNextRevalidation(['/packages', '/book', '/']);
      res.status(201).json({ success: true, data: pkg });
    } catch (err) {
      next(err);
    }
  }

  public static async updatePackage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const payload = normalizePackagePayload(req.body);
      const pkg = await Package.findByIdAndUpdate(req.params.id as string, payload, {
        new: true,
        runValidators: true
      });
      if (!pkg) throw new NotFoundError('Package');
      await RevalidationService.triggerNextRevalidation(['/packages', '/book', '/']);
      res.json({ success: true, data: pkg });
    } catch (err) {
      next(err);
    }
  }

  public static async togglePackageVisibility(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const pkg = await Package.findById(req.params.id as string);
      if (!pkg) throw new NotFoundError('Package');
      pkg.is_visible = req.body.is_visible !== undefined ? Boolean(req.body.is_visible) : !pkg.is_visible;
      await pkg.save();
      await RevalidationService.triggerNextRevalidation(['/packages', '/book', '/']);
      res.json({ success: true, data: pkg });
    } catch (err) {
      next(err);
    }
  }

  public static async deletePackage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const pkg = await Package.findByIdAndDelete(req.params.id as string);
      if (!pkg) throw new NotFoundError('Package');
      await RevalidationService.triggerNextRevalidation(['/packages', '/book', '/']);
      res.json({ success: true, message: 'Package deleted successfully.' });
    } catch (err) {
      next(err);
    }
  }

  // Portfolio CRUD
  public static async getPortfolio(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await PortfolioItem.find().sort({ sort_order: 1 });
      const mapped = items.map((item) => ({
        _id: item._id,
        media_type: item.media_type,
        category: item.category,
        image_key: item.image_key,
        image_url: item.image_key ? StorageService.getPublicUrl(item.image_key) : null,
        youtube_url: item.youtube_url,
        youtube_id: item.youtube_id,
        package_tier: item.package_tier,
        is_featured: item.is_featured,
        sort_order: item.sort_order,
        created_at: item.created_at,
        updated_at: item.updated_at
      }));
      res.json({ success: true, data: mapped });
    } catch (err) {
      next(err);
    }
  }

  public static async uploadPortfolioImage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body;
      if (!Buffer.isBuffer(body) || body.length === 0) {
        throw new BadRequestError('Empty image file.');
      }

      const rawName = String(req.query.filename || req.headers['x-file-name'] || 'photo.jpg');
      const ext = path.extname(rawName).toLowerCase() || '.jpg';
      const contentType = String(req.headers['content-type'] || 'image/jpeg').split(';')[0];
      const key = `public/portfolio/${crypto.randomUUID()}${ext}`;

      await StorageService.uploadBuffer(key, body, contentType, R2_CONFIG.publicBucket);

      res.status(201).json({
        success: true,
        data: {
          image_key: key,
          image_url: StorageService.getPublicUrl(key)
        }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async createPortfolioItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const payload = normalizePortfolioPayload(req.body);
      const item = await PortfolioItem.create(payload);
      await RevalidationService.triggerNextRevalidation(['/portfolio', '/']);
      res.status(201).json({ success: true, data: item });
    } catch (err) {
      next(err);
    }
  }

  public static async updatePortfolioItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const payload = normalizePortfolioPayload(req.body);
      const item = await PortfolioItem.findByIdAndUpdate(req.params.id as string, payload, {
        new: true,
        runValidators: true
      });
      if (!item) throw new NotFoundError('Portfolio item');
      await RevalidationService.triggerNextRevalidation(['/portfolio', '/']);
      res.json({ success: true, data: item });
    } catch (err) {
      next(err);
    }
  }

  public static async deletePortfolioItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const item = await PortfolioItem.findByIdAndDelete(req.params.id as string);
      if (!item) throw new NotFoundError('Portfolio item');
      await RevalidationService.triggerNextRevalidation(['/portfolio', '/']);
      res.json({ success: true, message: 'Portfolio item deleted.' });
    } catch (err) {
      next(err);
    }
  }

  // Home Page CMS
  public static async getHomeCms(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const home = await HomePageContent.findOne();
      res.json({ success: true, data: home });
    } catch (err) {
      next(err);
    }
  }

  public static async updateHomeCms(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const {
        slider_videos,
        intro_heading,
        intro_text,
        featured_items,
        cta_book_label,
        cta_packages_label,
        cta_book_visible,
        cta_packages_visible
      } = req.body;

      const normalizedVideos = Array.isArray(slider_videos)
        ? slider_videos
            .filter((v: any) => v?.youtube_url && String(v.youtube_url).trim().length > 0)
            .map((v: any, idx: number) => {
              const urlStr = String(v.youtube_url).trim();
              const extractedId = extractYoutubeId(urlStr);
              if (!extractedId) {
                throw new BadRequestError(`Invalid YouTube URL at position ${idx + 1}: ${urlStr}`);
              }
              return {
                youtube_url: urlStr,
                youtube_id: extractedId,
                sort_order: v.sort_order ?? idx + 1
              };
            })
        : undefined;

      const updatePayload: any = {};
      if (normalizedVideos !== undefined) updatePayload.slider_videos = normalizedVideos;
      if (intro_heading !== undefined) updatePayload.intro_heading = intro_heading;
      if (intro_text !== undefined) updatePayload.intro_text = intro_text;
      if (featured_items !== undefined) updatePayload.featured_items = featured_items;
      if (cta_book_label !== undefined) updatePayload.cta_book_label = cta_book_label;
      if (cta_packages_label !== undefined) updatePayload.cta_packages_label = cta_packages_label;
      if (cta_book_visible !== undefined) updatePayload.cta_book_visible = cta_book_visible;
      if (cta_packages_visible !== undefined) updatePayload.cta_packages_visible = cta_packages_visible;

      const home = await HomePageContent.findOneAndUpdate({}, updatePayload, {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true
      });
      await RevalidationService.triggerNextRevalidation(['/']);
      res.json({ success: true, data: home, message: 'Homepage CMS updated and cache purged.' });
    } catch (err) {
      next(err);
    }
  }

  // Testimonials CRUD
  public static async getTestimonials(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await Testimonial.find().sort({ sort_order: 1 });
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }

  public static async createTestimonial(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const item = await Testimonial.create(req.body);
      await RevalidationService.triggerNextRevalidation(['/']);
      res.status(201).json({ success: true, data: item });
    } catch (err) {
      next(err);
    }
  }

  public static async updateTestimonial(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const item = await Testimonial.findByIdAndUpdate(req.params.id as string, req.body, {
        new: true,
        runValidators: true
      });
      if (!item) throw new NotFoundError('Testimonial');
      await RevalidationService.triggerNextRevalidation(['/']);
      res.json({ success: true, data: item });
    } catch (err) {
      next(err);
    }
  }

  public static async deleteTestimonial(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const item = await Testimonial.findByIdAndDelete(req.params.id as string);
      if (!item) throw new NotFoundError('Testimonial');
      await RevalidationService.triggerNextRevalidation(['/']);
      res.json({ success: true, message: 'Testimonial deleted.' });
    } catch (err) {
      next(err);
    }
  }

  // About Page & Team CRUD
  public static async getAboutCms(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const [about, team] = await Promise.all([
        AboutContent.findOne(),
        TeamMember.find().sort({ sort_order: 1 })
      ]);
      res.json({
        success: true,
        data: {
          story_text: about?.story_text || '',
          why_choose_us: about?.why_choose_us || '',
          achievements: about?.achievements || [],
          team_members: team
        }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async updateAboutCms(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { story_text, why_choose_us, achievements } = req.body;
      const about = await AboutContent.findOneAndUpdate(
        {},
        { story_text, why_choose_us, achievements },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
      );
      await RevalidationService.triggerNextRevalidation(['/about']);
      res.json({ success: true, data: about, message: 'About page updated.' });
    } catch (err) {
      next(err);
    }
  }

  public static async createTeamMember(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const member = await TeamMember.create(req.body);
      await RevalidationService.triggerNextRevalidation(['/about']);
      res.status(201).json({ success: true, data: member });
    } catch (err) {
      next(err);
    }
  }

  public static async updateTeamMember(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const member = await TeamMember.findByIdAndUpdate(req.params.id as string, req.body, {
        new: true,
        runValidators: true
      });
      if (!member) throw new NotFoundError('Team member');
      await RevalidationService.triggerNextRevalidation(['/about']);
      res.json({ success: true, data: member });
    } catch (err) {
      next(err);
    }
  }

  public static async deleteTeamMember(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const member = await TeamMember.findByIdAndDelete(req.params.id as string);
      if (!member) throw new NotFoundError('Team member');
      await RevalidationService.triggerNextRevalidation(['/about']);
      res.json({ success: true, message: 'Team member removed.' });
    } catch (err) {
      next(err);
    }
  }
}
