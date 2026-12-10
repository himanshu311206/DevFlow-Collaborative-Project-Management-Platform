import { prisma } from '../config/database.js';
import { createOnboardingService } from '../services/onboarding.service.js';

const onboardingService = createOnboardingService({ db: prisma });

export async function getOnboarding(req, res, next) {
  try {
    const data = await onboardingService.getState(req.user.id);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function updateOnboarding(req, res, next) {
  try {
    const data = await onboardingService.setDismissed(
      req.user.id,
      req.validated.body.dismissed
    );
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
}
