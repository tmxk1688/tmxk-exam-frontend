import { useEffect, useRef, useState } from 'react';
import { useUserPreferences } from '../context/UserPreferences';

const THRESHOLDS = [
  { seconds: 600, key: '10', level: 'warn10', alertKey: 'exam.alert10' },
  { seconds: 300, key: '5', level: 'warn5', alertKey: 'exam.alert5' },
  { seconds: 60, key: '1', level: 'warn1', alertKey: 'exam.alert1' }
];

export function useExamCountdownAlerts(timeLeft) {
  const { t } = useUserPreferences();
  const warnedRef = useRef({});
  const [alert, setAlert] = useState(null);
  const [barLevel, setBarLevel] = useState('normal');

  useEffect(() => {
    if (timeLeft <= 60) setBarLevel('warn1');
    else if (timeLeft <= 300) setBarLevel('warn5');
    else if (timeLeft <= 600) setBarLevel('warn10');
    else setBarLevel('normal');

    for (const item of THRESHOLDS) {
      if (timeLeft <= item.seconds && timeLeft > 0 && !warnedRef.current[item.key]) {
        warnedRef.current[item.key] = true;
        setAlert({
          level: item.level,
          message: t(item.alertKey)
        });
        break;
      }
    }
  }, [timeLeft, t]);

  const barMessage = barLevel === 'warn1'
    ? t('exam.bar1')
    : barLevel === 'warn5'
      ? t('exam.bar5')
      : barLevel === 'warn10'
        ? t('exam.bar10')
        : '';

  return {
    alert,
    dismissAlert: () => setAlert(null),
    barLevel,
    barMessage
  };
}
