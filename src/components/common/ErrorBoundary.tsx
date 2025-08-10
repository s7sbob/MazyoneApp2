import React, { Component, ErrorInfo, ReactNode } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { COLORS, THEME_CONFIG } from '../../utils/theme/colors';
import { CustomButton } from './index';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({
      error,
      errorInfo,
    });

    // Log error to crash reporting service
    console.error('ErrorBoundary caught an error:', error, errorInfo);

    // You can integrate with crash reporting services like Crashlytics here
    // crashlytics().recordError(error);
  }

  handleRestart = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  handleShowDetails = () => {
    const { error, errorInfo } = this.state;
    const errorMessage = `
خطأ: ${error?.message || 'خطأ غير معروف'}

تفاصيل الخطأ:
${errorInfo?.componentStack || 'لا توجد تفاصيل إضافية'}

Stack Trace:
${error?.stack || 'لا يوجد stack trace'}
    `;

    Alert.alert(
      'تفاصيل الخطأ',
      errorMessage,
      [
        {
          text: 'نسخ',
          onPress: () => {
            // Copy to clipboard if needed
            console.log('Error details copied');
          },
        },
        { text: 'إغلاق', style: 'cancel' },
      ],
      { cancelable: true }
    );
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <SafeAreaView style={styles.container}>
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.iconContainer}>
              <Icon name="error-outline" size={80} color={COLORS.error} />
            </View>

            <Text style={styles.title}>حدث خطأ غير متوقع</Text>
            <Text style={styles.message}>
              نعتذر، حدث خطأ في التطبيق. يرجى إعادة المحاولة أو إعادة تشغيل التطبيق.
            </Text>

            <View style={styles.actionsContainer}>
              <CustomButton
                title="إعادة المحاولة"
                onPress={this.handleRestart}
                variant="primary"
                size="large"
                style={styles.button}
                icon="refresh"
              />

              <CustomButton
                title="عرض التفاصيل"
                onPress={this.handleShowDetails}
                variant="outline"
                size="medium"
                style={styles.button}
                icon="info"
              />
            </View>

            <View style={styles.tipsContainer}>
              <Text style={styles.tipsTitle}>نصائح لحل المشكلة:</Text>
              <Text style={styles.tip}>• تأكد من اتصالك بالإنترنت</Text>
              <Text style={styles.tip}>• أغلق التطبيق وأعد فتحه</Text>
              <Text style={styles.tip}>• تحديث التطبيق إلى أحدث إصدار</Text>
              <Text style={styles.tip}>• إعادة تشغيل الجهاز</Text>
            </View>
          </ScrollView>
        </SafeAreaView>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },

  iconContainer: {
    marginBottom: 24,
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 16,
    fontFamily: 'Cairo-Bold',
  },

  message: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
    paddingHorizontal: 20,
    fontFamily: 'Cairo-Regular',
  },

  actionsContainer: {
    width: '100%',
    marginBottom: 32,
  },

  button: {
    marginBottom: 12,
  },

  tipsContainer: {
    width: '100%',
    backgroundColor: COLORS.infoAlpha10,
    padding: 16,
    borderRadius: THEME_CONFIG.borderRadius.lg,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.info,
  },

  tipsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.info,
    marginBottom: 12,
    fontFamily: 'Cairo-SemiBold',
  },

  tip: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 6,
    fontFamily: 'Cairo-Regular',
  },
});

export default ErrorBoundary;
