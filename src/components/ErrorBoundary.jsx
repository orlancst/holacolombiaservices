import { Component } from 'react';
import { withTranslation } from 'react-i18next';
import AdminErrorScreen from './admin/AdminErrorScreen';

/** Shows an error screen instead of a blank page when a child fails to render. */
class AdminErrorBoundary extends Component {
    state = { hasError: false };

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error, info) {
        console.error('Admin panel render error:', error, info.componentStack);
    }

    render() {
        if (!this.state.hasError) return this.props.children;
        return (
            <AdminErrorScreen
                message={this.props.t('admin.unexpectedError')}
                onRetry={() => window.location.reload()}
            />
        );
    }
}

const ErrorBoundary = withTranslation()(AdminErrorBoundary);

export default ErrorBoundary;
