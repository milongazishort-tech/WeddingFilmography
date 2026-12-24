import express, { Router } from 'express';
import { AdminOperationsController } from '../../controllers/adminOperations.controller.js';
import { CmsController } from '../../controllers/cms.controller.js';
import { RoomController } from '../../controllers/room.controller.js';
import { ReportController } from '../../controllers/report.controller.js';
import { SettingsAndContactsController } from '../../controllers/settingsAndContacts.controller.js';
import { requireAdmin } from '../../middlewares/auth.js';

const router = Router();

// Protect all admin operation routes
router.use(requireAdmin);

// Financial Reports
router.get('/reports/payments', ReportController.getFinancialReport);
router.get('/reports/payments/export', ReportController.exportReport);

// Site Settings
router.get('/settings', SettingsAndContactsController.getSettings);
router.put('/settings', SettingsAndContactsController.updateSettings);
router.post('/settings/test-email', SettingsAndContactsController.testEmail);

// Payment Methods
router.get('/payment-methods', SettingsAndContactsController.getPaymentMethods);
router.post('/payment-methods', SettingsAndContactsController.createPaymentMethod);
router.put('/payment-methods/:id', SettingsAndContactsController.updatePaymentMethod);
router.patch('/payment-methods/:id/toggle', SettingsAndContactsController.togglePaymentMethod);
router.delete('/payment-methods/:id', SettingsAndContactsController.deletePaymentMethod);

// Contact Inquiries
router.get('/contacts', SettingsAndContactsController.getContacts);
router.patch('/contacts/:id/read', SettingsAndContactsController.toggleContactRead);
router.post('/contacts/:id/reply', SettingsAndContactsController.replyContact);
router.delete('/contacts/:id', SettingsAndContactsController.deleteContact);

// Photo Selection Rooms & Uploads
router.post('/rooms', RoomController.createRoom);
router.get('/rooms', RoomController.getRooms);
router.get('/rooms/:id', RoomController.getRoomById);
router.patch('/rooms/:id', RoomController.updateRoom);
router.get('/rooms/:id/selected-photos', RoomController.getSelectedPhotos);
router.get('/rooms/:id/photos/:photoId/download', RoomController.downloadOriginalPhoto);
router.post('/rooms/:id/photos/presign', RoomController.getPresignedUrls);
router.post('/rooms/:id/photos/uploaded', RoomController.confirmUploadedPhotos);
router.get('/rooms/:id/watermark-status', RoomController.getWatermarkStatus);
router.patch('/rooms/:id/lock', RoomController.setRoomLock);
router.get('/rooms/:id/export-selections', RoomController.exportSelections);
router.delete('/rooms/:id', RoomController.deleteRoom);

// Bookings
router.get('/bookings', AdminOperationsController.getBookings);
router.get('/bookings/:id', AdminOperationsController.getBookingById);
router.patch('/bookings/:id/status', AdminOperationsController.updateBookingStatus);
router.post('/bookings/:id/payments', AdminOperationsController.addPayment);
router.patch('/bookings/:id/payments/:paymentId', AdminOperationsController.verifyPayment);
router.get('/bookings/:id/receipt', AdminOperationsController.downloadReceipt);

// Events & Production Calendar
router.get('/events/calendar', AdminOperationsController.getCalendar);
router.patch('/events/:id/status', AdminOperationsController.updateEventStatus);
router.post('/events/:id/acknowledge-conflict', AdminOperationsController.acknowledgeConflict);

// CMS Management - Packages
router.get('/cms/packages', CmsController.getPackages);
router.post('/cms/packages', CmsController.createPackage);
router.put('/cms/packages/:id', CmsController.updatePackage);
router.patch('/cms/packages/:id', CmsController.updatePackage);
router.patch('/cms/packages/:id/toggle-visibility', CmsController.togglePackageVisibility);
router.delete('/cms/packages/:id', CmsController.deletePackage);

// CMS Management - Portfolio
router.get('/cms/portfolio', CmsController.getPortfolio);
router.post(
  '/cms/portfolio/upload',
  express.raw({ type: () => true, limit: '20mb' }),
  CmsController.uploadPortfolioImage
);
router.post('/cms/portfolio', CmsController.createPortfolioItem);
router.put('/cms/portfolio/:id', CmsController.updatePortfolioItem);
router.patch('/cms/portfolio/:id', CmsController.updatePortfolioItem);
router.delete('/cms/portfolio/:id', CmsController.deletePortfolioItem);

// CMS Management - Home, Testimonials, About & Team
router.get('/cms/home', CmsController.getHomeCms);
router.put('/cms/home', CmsController.updateHomeCms);
router.patch('/cms/home', CmsController.updateHomeCms);

router.get('/cms/testimonials', CmsController.getTestimonials);
router.post('/cms/testimonials', CmsController.createTestimonial);
router.put('/cms/testimonials/:id', CmsController.updateTestimonial);
router.patch('/cms/testimonials/:id', CmsController.updateTestimonial);
router.delete('/cms/testimonials/:id', CmsController.deleteTestimonial);

router.get('/cms/about', CmsController.getAboutCms);
router.put('/cms/about', CmsController.updateAboutCms);
router.post('/cms/team', CmsController.createTeamMember);
router.put('/cms/team/:id', CmsController.updateTeamMember);
router.delete('/cms/team/:id', CmsController.deleteTeamMember);

export default router;
