import { Router } from 'express';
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

// Contact Inquiries
router.get('/contacts', SettingsAndContactsController.getContacts);
router.patch('/contacts/:id/read', SettingsAndContactsController.toggleContactRead);
router.delete('/contacts/:id', SettingsAndContactsController.deleteContact);

// Photo Selection Rooms & Uploads
router.post('/rooms', RoomController.createRoom);
router.get('/rooms', RoomController.getRooms);
router.get('/rooms/:id', RoomController.getRoomById);
router.post('/rooms/:id/photos/presign', RoomController.getPresignedUrls);
router.post('/rooms/:id/photos/uploaded', RoomController.confirmUploadedPhotos);
router.get('/rooms/:id/watermark-status', RoomController.getWatermarkStatus);
router.patch('/rooms/:id/lock', RoomController.setRoomLock);
router.get('/rooms/:id/export-selections', RoomController.exportSelections);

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

// CMS Management
router.get('/cms/packages', CmsController.getPackages);
router.post('/cms/packages', CmsController.createPackage);
router.patch('/cms/packages/:id', CmsController.updatePackage);
router.delete('/cms/packages/:id', CmsController.deletePackage);

router.get('/cms/portfolio', CmsController.getPortfolio);
router.post('/cms/portfolio', CmsController.createPortfolioItem);
router.delete('/cms/portfolio/:id', CmsController.deletePortfolioItem);

router.patch('/cms/home', CmsController.updateHomeCms);

export default router;
