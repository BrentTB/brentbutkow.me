import { useState } from 'react'
import { DRIVE_UPGRADE_IDS, UPGRADE_DEFINITIONS } from '../../engine/upgrades'
import { UpgradeCategory } from '../../engine/types'
import type { UpgradeId } from '../../engine/upgrade-ids'
import { useGameUIState } from '../../useGameUIState'
import { UpgradeCard } from './UpgradeCard'
import detailStyles from './WeaponDetail.module.scss'
import listStyles from './WeaponsList.module.scss'

type ShipTabProps = {
  onPurchase: (upgradeId: UpgradeId) => void
}

const DRIVE_SET = new Set<UpgradeId>(DRIVE_UPGRADE_IDS)

// Ship tab: core ship upgrades at the top level, with the Drive
// upgrades tucked behind a drill-down (mirrors the weapon list → detail pattern).
export function ShipTab({ onPurchase }: ShipTabProps) {
  const uiState = useGameUIState()
  const [showDrive, setShowDrive] = useState(false)

  const shipUpgrades = Object.values(UPGRADE_DEFINITIONS).filter(
    (def) => def.category === UpgradeCategory.ship
  )
  const driveUpgrades = shipUpgrades.filter((def) => DRIVE_SET.has(def.id))
  const coreUpgrades = shipUpgrades.filter((def) => !DRIVE_SET.has(def.id))

  const renderCard = (id: UpgradeId) => (
    <UpgradeCard
      key={id}
      def={UPGRADE_DEFINITIONS[id]}
      currentTier={uiState.upgrades[id]?.currentTier ?? 0}
      currency={uiState.currency}
      upgrades={uiState.upgrades}
      onPurchase={onPurchase}
    />
  )

  if (showDrive) {
    return (
      <>
        <button
          className={detailStyles.backBtn}
          onClick={() => setShowDrive(false)}
          aria-label="Back to ship upgrades"
        >
          ← Drive
        </button>
        {driveUpgrades.map((def) => renderCard(def.id))}
      </>
    )
  }

  return (
    <>
      {coreUpgrades.map((def) => renderCard(def.id))}
      <button
        type="button"
        className={`${listStyles.weaponCard} ${listStyles.weaponCardBtn}`}
        onClick={() => setShowDrive(true)}
      >
        <span className={listStyles.weaponName}>Drive</span>
        <span className={listStyles.weaponArrow}>→</span>
      </button>
    </>
  )
}
