import { Education } from '../../../data/data.types'
import { educationId } from '../../../data/entry-ids'
import { DetailCard } from '../../../components/cards/DetailCard'

const PILLS_TO_SHOW = 2
export function EducationCard({
  degree,
  institution,
  link,
  period,
  description,
  achievements,
  funNote,
}: Education) {
  return (
    <DetailCard
      id={educationId({ institution })}
      title={degree}
      subtitle={institution}
      subtitleLink={link}
      period={period}
      descriptions={description}
      funNote={funNote}
      pills={achievements}
      pillsLimit={PILLS_TO_SHOW}
    />
  )
}
