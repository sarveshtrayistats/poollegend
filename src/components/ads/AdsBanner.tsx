import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

const BANNER_UNIT_ID = 'ca-app-pub-5686269557208989/8782668609';

export default function AdsBanner() {
  return (
    <View style={styles.wrap}>
      <BannerAd
        unitId={__DEV__ ? TestIds.BANNER : BANNER_UNIT_ID}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', alignItems: 'center' },
});