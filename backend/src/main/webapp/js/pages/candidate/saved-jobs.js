import { start } from '../../app.js';
import { t } from '../../core/i18n.js';
import { savedJob } from '../../services/index.js';
import { link, title, empty } from '../../components/ui/index.js';
import { jobCards } from '../../components/domain/job-card.js';
async function savedJobs(pageContext) {
  const rows = await savedJob.listMine();
  pageContext.paint(
    title(
      t('nav.saved'),
      t('candidate.savedJobs.revisitJobsYouAreInterestedIn'),
    ) +
      (rows.length
        ? jobCards(rows)
        : empty(
            t('candidate.savedJobs.noSavedJobsYet'),
            t('candidate.savedJobs.bookmarkAListingToAddItHere'),
            link(t('nav.jobs'), 'jobs.html', 'primary'),
          )),
  );
}
void start(savedJobs);
