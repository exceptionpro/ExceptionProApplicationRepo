import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import HeaderNav from './components/HeaderNav';
import Login from './pages/Login';
import Register from './pages/Register';
import ResetPassword from './pages/ResetPassword';
import Profile from './pages/Profile';
import ProfileCompletion from './pages/ProfileCompletion';
import AdminDashboard from './pages/AdminDashboard';
import SocialFeed from './pages/SocialFeed';
import Catalogue from './pages/Catalogue';
import Requisition from './pages/Requisition';
import RequestNotification from './pages/RequestNotification';
import CollaborationRequisition from './pages/CollaborationRequisition';
import CollaborationRequestNotification from './pages/CollaborationRequestNotification';
import Notifications from './pages/Notifications';
import Invoices from './pages/Invoices';
import PurchaseReceipts from './pages/PurchaseReceipts';
import ReplacementRequests from './pages/ReplacementRequests';
import Reconciliation from './pages/Reconciliation';
import Payments from './pages/Payments';
import BuyerDashboard from './pages/BuyerDashboard';
import SupplierDashboard from './pages/SupplierDashboard';
import Messaging from './pages/Messaging';
import MessagingWidget from './components/MessagingWidget';
import TermsAndConditions from './pages/TermsAndConditions';
import PrivacyPolicy from './pages/PrivacyPolicy';
import CodeOfConduct from './pages/CodeOfConduct';
import Disclaimer from './pages/Disclaimer';
import FeedbackAndSuggestions from './pages/FeedbackAndSuggestions';
import AdminFeedbackSuggestions from './pages/AdminFeedbackSuggestions';
import SupportOurPlatform from './pages/SupportOurPlatform';
import AdminSupportPlatform from './pages/AdminSupportPlatform';
import AdminManagePosts from './pages/AdminManagePosts';

const AppContent: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="app-container">
      <HeaderNav />

      <Routes>
        <Route path="/" element={<Navigate to={user ? (!user.profileComplete ? "/profile-completion" : (user.role === 'ROLE_ADMIN' ? "/admin" : "/feed")) : "/login"} replace />} />
        <Route path="/login" element={user ? <Navigate to={!user.profileComplete ? "/profile-completion" : "/"} replace /> : <Login />} />
        <Route path="/register" element={user ? <Navigate to={!user.profileComplete ? "/profile-completion" : "/feed"} replace /> : <Register />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route path="/dashboard" element={
          <PrivateRoute>
            {user?.accountType?.toLowerCase() === 'supplier' ? <SupplierDashboard /> : <BuyerDashboard />}
          </PrivateRoute>
        } />

        <Route path="/feed" element={
          <PrivateRoute>
            <SocialFeed />
          </PrivateRoute>
        } />

        <Route path="/notifications" element={
          <PrivateRoute>
            <Notifications />
          </PrivateRoute>
        } />

        <Route path="/messaging" element={
          <PrivateRoute>
            <Messaging />
          </PrivateRoute>
        } />

        <Route path="/profile" element={
          <PrivateRoute>
            <Profile />
          </PrivateRoute>
        } />

        <Route path="/catalogue" element={
          <PrivateRoute>
            <Catalogue />
          </PrivateRoute>
        } />

        <Route path="/requisition" element={
          <PrivateRoute>
            <Requisition />
          </PrivateRoute>
        } />

        <Route path="/requisitions" element={
          <PrivateRoute>
            <Requisition />
          </PrivateRoute>
        } />

        <Route path="/request-notification" element={
          <PrivateRoute>
            <RequestNotification />
          </PrivateRoute>
        } />

        <Route path="/collaboration-requisition" element={
          <PrivateRoute>
            <CollaborationRequisition />
          </PrivateRoute>
        } />

        <Route path="/collaboration-requisitions" element={
          <PrivateRoute>
            <CollaborationRequisition />
          </PrivateRoute>
        } />

        <Route path="/collaboration-request-notification" element={
          <PrivateRoute>
            <CollaborationRequestNotification />
          </PrivateRoute>
        } />

        <Route path="/invoices" element={
          <PrivateRoute>
            <Invoices />
          </PrivateRoute>
        } />

        <Route path="/purchase-receipts" element={
          <PrivateRoute>
            <PurchaseReceipts />
          </PrivateRoute>
        } />

        <Route path="/replacement-requests" element={
          <PrivateRoute>
            <ReplacementRequests />
          </PrivateRoute>
        } />

        <Route path="/replacements" element={
          <PrivateRoute>
            <ReplacementRequests />
          </PrivateRoute>
        } />

        <Route path="/replacement-confirmations" element={
          <PrivateRoute>
            <ReplacementRequests />
          </PrivateRoute>
        } />

        <Route path="/replacement-acknowledgements" element={
          <PrivateRoute>
            <ReplacementRequests />
          </PrivateRoute>
        } />

        <Route path="/receipts" element={
          <PrivateRoute>
            <PurchaseReceipts />
          </PrivateRoute>
        } />

        <Route path="/receipt-confirmations" element={
          <PrivateRoute>
            <PurchaseReceipts />
          </PrivateRoute>
        } />

        <Route path="/receipt-acknowledgements" element={
          <PrivateRoute>
            <PurchaseReceipts />
          </PrivateRoute>
        } />

        <Route path="/reconciliation" element={
          <PrivateRoute>
            <Reconciliation />
          </PrivateRoute>
        } />

        <Route path="/payments" element={
          <PrivateRoute>
            <Payments />
          </PrivateRoute>
        } />

        <Route path="/profile-completion" element={
          <PrivateRoute>
            <ProfileCompletion />
          </PrivateRoute>
        } />

        <Route path="/admin" element={
          <PrivateRoute requireAdmin={true}>
            <AdminDashboard />
          </PrivateRoute>
        } />

        <Route path="/admin/manage-posts" element={
          <PrivateRoute requireAdmin={true}>
            <AdminManagePosts />
          </PrivateRoute>
        } />

        <Route path="/admin/feedback-suggestions" element={
          <PrivateRoute requireAdmin={true}>
            <AdminFeedbackSuggestions />
          </PrivateRoute>
        } />

        <Route path="/admin/support-our-platform" element={
          <PrivateRoute requireAdmin={true}>
            <AdminSupportPlatform />
          </PrivateRoute>
        } />

        {/* Feedback and Suggestions Page */}
        <Route path="/feedback-and-suggestions" element={
          <PrivateRoute>
            <FeedbackAndSuggestions />
          </PrivateRoute>
        } />
        <Route path="/feedback-suggestions" element={
          <PrivateRoute>
            <FeedbackAndSuggestions />
          </PrivateRoute>
        } />

        {/* Support Our Platform Page */}
        <Route path="/support-our-platform" element={
          <PrivateRoute>
            <SupportOurPlatform />
          </PrivateRoute>
        } />

        {/* Legal & Policy Pages */}
        <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
        <Route path="/terms" element={<TermsAndConditions />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/code-of-conduct" element={<CodeOfConduct />} />
        <Route path="/disclaimer" element={<Disclaimer />} />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>

      {/* Global Collapsible Bottom-Right Messaging Chat Window */}
      {user && <MessagingWidget />}
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
};

export default App;
