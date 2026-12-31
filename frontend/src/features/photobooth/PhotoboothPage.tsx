import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { usePhotoboothStore, STEPS } from '../../stores/photoboothStore'
import { brandVars } from '../../lib/brand'
import AttractScreen from './components/AttractScreen'
import TemplateSelection from './components/TemplateSelection'
import PaymentScreen from './components/PaymentScreen'
import CameraCapture from './components/CameraCapture'
import PhotoReview from './components/PhotoReview'
import EmailQRScreen from './components/EmailQRScreen'
import PromotionScreen from './components/PromotionScreen'

const SCREENS: Record<string, () => JSX.Element | null> = {
  [STEPS.IDLE]: AttractScreen,
  [STEPS.TEMPLATE_SELECT]: TemplateSelection,
  [STEPS.PAYMENT]: PaymentScreen,
  [STEPS.CAPTURE]: CameraCapture,
  [STEPS.PHOTO_REVIEW]: PhotoReview,
  [STEPS.EMAIL_QR]: EmailQRScreen,
  [STEPS.PROMOTION]: PromotionScreen,
}

export default function PhotoboothPage() {
  const { deviceToken = '' } = useParams()
  const { currentStep, merchantData, fetchAttractData } = usePhotoboothStore()

  useEffect(() => {
    fetchAttractData(deviceToken)
  }, [deviceToken, fetchAttractData])

  const Screen = SCREENS[currentStep] || AttractScreen

  return (
    <div
      className="h-full w-full overflow-hidden bg-bg font-body"
      style={brandVars(merchantData?.primary_color, merchantData?.font)}
    >
      <Screen key={currentStep} />
    </div>
  )
}
