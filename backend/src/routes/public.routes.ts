import { Router } from 'express';
import { PublicController } from '../controllers/public.controller.js';
import { validate } from '../middlewares/validate.js';
import { bookingRateLimiter } from '../middlewares/rateLimiter.js';
import { contactSubmissionSchema, bookingSubmissionSchema } from '../schemas/public.schema.js';

const router = Router();

router.get('/home', PublicController.getHome);
router.get('/packages', PublicController.getPackages);
router.get('/portfolio', PublicController.getPortfolio);
router.get('/testimonials', PublicController.getTestimonials);
router.get('/about', PublicController.getAbout);
router.get('/contact-info', PublicController.getContactInfo);
router.get('/payment-methods', PublicController.getPaymentMethods);

router.post('/contact', validate(contactSubmissionSchema), PublicController.submitContact);
router.post('/bookings', bookingRateLimiter, validate(bookingSubmissionSchema), PublicController.submitBooking);

export default router;
