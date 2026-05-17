import React, { useState } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { colors } from '../theme';

interface Point {
  date: string;
  cumulative: number;
}

interface Props {
  data: Point[];
  height?: number;
}

const WIDTH = Dimensions.get('window').width - 32;

export function ScrubChart({ data, height = 180 }: Props) {
  const [focused, setFocused] = useState<{ value: number; date: string } | null>(null);

  if (data.length === 0) {
    return (
      <View style={[styles.empty, { height }]}>
        <Text style={styles.emptyText}>No closed trades yet</Text>
      </View>
    );
  }

  const display = focused ?? { value: data[data.length - 1].cumulative, date: data[data.length - 1].date };
  const isPositive = display.value >= 0;
  const lineColor = isPositive ? colors.primary : colors.loss;

  const chartData = data.map((p) => ({
    value: p.cumulative,
    date: p.date,
    dataPointColor: lineColor,
    dataPointRadius: 0,
  }));

  return (
    <View>
      <Text style={[styles.hoverValue, { color: lineColor }]}>
        {display.value >= 0 ? '+' : ''}${display.value.toFixed(2)}
      </Text>
      <Text style={styles.hoverDate}>{display.date}</Text>
      <LineChart
        data={chartData}
        width={WIDTH}
        height={height}
        color={lineColor}
        thickness={2}
        startFillColor={lineColor}
        endFillColor={lineColor}
        startOpacity={0.3}
        endOpacity={0.05}
        areaChart
        curved
        hideDataPoints
        hideYAxisText
        xAxisColor={colors.cardBorder}
        yAxisColor="transparent"
        rulesColor="transparent"
        backgroundColor={colors.background}
        focusEnabled
        showDataPointOnFocus
        showStripOnFocus
        stripColor={colors.textMuted}
        stripOpacity={0.4}
        dataPointsRadius={4}
        dataPointsColor={lineColor}
        onFocus={(item: { value: number; date: string }) => setFocused({ value: item.value, date: item.date })}
        noOfSections={0}
        xAxisLabelTexts={
          data.length > 1
            ? data.map((p, i) =>
                i === 0 || i === Math.floor(data.length / 2) || i === data.length - 1
                  ? p.date.slice(5)
                  : ''
              )
            : undefined
        }
        xAxisLabelTextStyle={{ color: colors.textMuted, fontSize: 10 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: { color: colors.textMuted, fontSize: 14 },
  hoverValue: { fontSize: 28, fontWeight: '700', textAlign: 'center' },
  hoverDate: { fontSize: 12, color: colors.textMuted, textAlign: 'center', marginBottom: 4 },
});
