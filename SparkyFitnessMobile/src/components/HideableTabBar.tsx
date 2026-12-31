import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  withTiming,
} from 'react-native-reanimated';
import { useActiveWorkoutBarPadding } from './ActiveWorkoutBar';
import { useScreenReaderEnabled } from '../hooks/useScreenReaderEnabled';
import { useTabBarVisibilityStore } from '../stores/tabBarVisibilityStore';

/** The raised Add button sticks out this far above the bar. */
const ADD_BUTTON_OVERHANG = 20;

/**
 * Slides the bottom bar off the screen and gives its space to the page. It
 * stays put for screen readers and while a workout or recording bar is in it.
 *
 * When `floating` is true, renders as an absolute bottom overlay translated on
 * the GPU (`translateY`) so scrolled content glides behind the floating dock
 * with zero layout reflow.
 */
export default function HideableTabBar({
  floating = false,
  children,
}: {
  floating?: boolean;
  children: React.ReactNode;
}) {
  const scrolledAway = useTabBarVisibilityStore((s) => s.hidden);
  const workoutBarShowing = useActiveWorkoutBarPadding() > 0;
  const screenReader = useScreenReaderEnabled();
  const reducedMotion = useReducedMotion();
  const hidden = scrolledAway && !workoutBarShowing && !screenReader;
  const [height, setHeight] = useState(0);

  const style = useAnimatedStyle(() => {
    if (floating) {
      return {
        transform: [
          {
            translateY: withTiming(hidden ? height + ADD_BUTTON_OVERHANG : 0, {
              duration: reducedMotion ? 0 : 200,
            }),
          },
        ],
      };
    }
    return {
      marginBottom: withTiming(hidden ? -(height + ADD_BUTTON_OVERHANG) : 0, {
        duration: reducedMotion ? 0 : 200,
      }),
    };
  });

  if (floating) {
    return (
      <Animated.View
        pointerEvents={hidden ? 'none' : 'box-none'}
        style={[
          {
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 40,
          },
          style,
        ]}
      >
        <View
          pointerEvents="box-none"
          collapsable={false}
          onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
        >
          {children}
        </View>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={style}>
      <View
        collapsable={false}
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
      >
        {children}
      </View>
    </Animated.View>
  );
}
