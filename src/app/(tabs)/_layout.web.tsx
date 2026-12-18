import { Tabs } from 'expo-router/js-tabs';

import { Icon, type IconName } from '@/ui/icon';
import { useTheme } from '@/theme';

/**
 * Web version of the tab bar. NativeTabs renders a top text-only tab strip on web,
 * so the site uses a regular bottom tab bar with icons, which works well in phone browsers.
 */
export default function TabsLayout() {
  const theme = useTheme();
  const tabIcon = (name: IconName) =>
    function TabIcon({ focused }: { focused: boolean }) {
      return <Icon name={name} size={24} tint={focused ? theme.accent : theme.textSecondary} />;
    };
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('house.fill') }} />
      <Tabs.Screen name="play" options={{ title: 'Play', tabBarIcon: tabIcon('checkerboard.rectangle') }} />
      <Tabs.Screen name="learn" options={{ title: 'Learn', tabBarIcon: tabIcon('graduationcap.fill') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('person.crop.circle.fill') }} />
    </Tabs>
  );
}
