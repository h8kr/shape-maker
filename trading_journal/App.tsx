import 'react-native-gesture-handler';
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { PortfolioScreen } from './src/screens/PortfolioScreen';
import { AddTradeScreen } from './src/screens/AddTradeScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { AnalyticsScreen } from './src/screens/AnalyticsScreen';
import { ImportScreen } from './src/screens/ImportScreen';
import { colors } from './src/theme';

const Tab = createBottomTabNavigator();

const ICONS: Record<string, string> = {
  Portfolio: '📈',
  'Add Trade': '＋',
  History: '📋',
  Analytics: '📊',
  Import: '⬆️',
};

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationContainer>
        <StatusBar style="light" />
        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerStyle: { backgroundColor: colors.background, shadowColor: 'transparent', elevation: 0 },
            headerTitleStyle: { color: colors.textPrimary, fontSize: 18, fontWeight: '700' },
            tabBarStyle: {
              backgroundColor: colors.card,
              borderTopColor: colors.cardBorder,
              borderTopWidth: 1,
            },
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.textMuted,
            tabBarIcon: ({ focused }) => (
              <Text style={{ fontSize: 18, opacity: focused ? 1 : 0.5 }}>
                {ICONS[route.name] ?? '•'}
              </Text>
            ),
          })}
        >
          <Tab.Screen name="Portfolio" component={PortfolioScreen} />
          <Tab.Screen name="Add Trade" component={AddTradeScreen} />
          <Tab.Screen name="History" component={HistoryScreen} />
          <Tab.Screen name="Analytics" component={AnalyticsScreen} />
          <Tab.Screen name="Import" component={ImportScreen} />
        </Tab.Navigator>
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}
