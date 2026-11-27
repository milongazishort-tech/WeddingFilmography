import { Request, Response, NextFunction } from 'express';
import {
  Package,
  PortfolioItem,
  Testimonial,
  AboutContent,
  TeamMember,
  HomePageContent
} from '../models/index.js';
import { RevalidationService } from '../services/revalidation.service.js';
import { NotFoundError } from '../utils/AppError.js';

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
      const pkg = await Package.create(req.body);
      await RevalidationService.triggerNextRevalidation(['/packages', '/book']);
      res.status(201).json({ success: true, data: pkg });
    } catch (err) {
      next(err);
    }
  }

  public static async updatePackage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const pkg = await Package.findByIdAndUpdate(req.params.id as string, req.body, { new: true });
      if (!pkg) throw new NotFoundError('Package');
      await RevalidationService.triggerNextRevalidation(['/packages', '/book']);
      res.json({ success: true, data: pkg });
    } catch (err) {
      next(err);
    }
  }

  public static async deletePackage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await Package.findByIdAndDelete(req.params.id as string);
      await RevalidationService.triggerNextRevalidation(['/packages', '/book']);
      res.json({ success: true, message: 'Package deleted successfully.' });
    } catch (err) {
      next(err);
    }
  }

  // Portfolio CRUD
  public static async getPortfolio(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await PortfolioItem.find().sort({ sort_order: 1 });
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }

  public static async createPortfolioItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const item = await PortfolioItem.create(req.body);
      await RevalidationService.triggerNextRevalidation(['/portfolio', '/']);
      res.status(201).json({ success: true, data: item });
    } catch (err) {
      next(err);
    }
  }

  public static async deletePortfolioItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await PortfolioItem.findByIdAndDelete(req.params.id as string);
      await RevalidationService.triggerNextRevalidation(['/portfolio', '/']);
      res.json({ success: true, message: 'Portfolio item deleted.' });
    } catch (err) {
      next(err);
    }
  }

  // Home Page CMS
  public static async updateHomeCms(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const home = await HomePageContent.findOneAndUpdate({}, req.body, { upsert: true, new: true });
      await RevalidationService.triggerNextRevalidation(['/']);
      res.json({ success: true, data: home, message: 'Homepage CMS updated and cache purged.' });
    } catch (err) {
      next(err);
    }
  }
}
