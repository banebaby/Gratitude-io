import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { User, Mail, Phone, Shield } from 'lucide-react';

interface TipperInfoProps {
  selectedAmount: number;
  onInfoSubmit: (info: { 
    name: string; 
    contact: string; 
    contactType: 'email' | 'phone';
    optIn: boolean;
  }) => void;
  onBack: () => void;
  sessionId?: string;
  profileId?: string;
}

export function TipperInfo({ selectedAmount, onInfoSubmit, onBack, sessionId, profileId }: TipperInfoProps) {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [contactType, setContactType] = useState<'email' | 'phone'>('email');
  const [optIn, setOptIn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Load saved tip attempt data on mount (B2 - prefill on refresh)
  useEffect(() => {
    if (sessionId) {
      fetch(`/api/tips/attempt?session_id=${sessionId}`)
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data?.tip) {
            setName(data.tip.tipperName || '');
            setContact(data.tip.tipperPhoneE164 || data.tip.tipperEmail || '');
            setContactType(data.tip.tipperContactMethod || 'email');
            setOptIn(data.tip.tipperOptIn || false);
          }
        })
        .catch(() => {
          // Fallback to localStorage backup (B5)
          const backupKey = `tip_attempt.${sessionId}`;
          const backup = localStorage.getItem(backupKey);
          if (backup) {
            try {
              const data = JSON.parse(backup);
              setName(data.name || '');
              setContact(data.contact || '');
              setContactType(data.contactType || 'email');
              setOptIn(data.optIn || false);
            } catch {}
          }
        });
    }
  }, [sessionId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid()) return;

    setIsLoading(true);
    
    const info = { 
      name: name.trim(), 
      contact: contact.trim(), 
      contactType,
      optIn
    };

    try {
      // B5) Stash local backup for offline resilience
      if (sessionId) {
        const backupKey = `tip_attempt.${sessionId}`;
        localStorage.setItem(backupKey, JSON.stringify({
          ...info,
          ts: Date.now()
        }));
      }

      onInfoSubmit(info);
    } finally {
      setIsLoading(false);
    }
  };

  const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const isValidPhone = (phone: string) => /^[\+]?[1-9][\d]{3,14}$/.test(phone.replace(/[\s\-\(\)]/g, ''));

  const isFormValid = () => {
    if (!name.trim() || !contact.trim()) return false;
    if (contactType === 'email') return isValidEmail(contact);
    return isValidPhone(contact);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-slate-800/60 backdrop-blur-lg border border-slate-700/50 rounded-2xl p-6 shadow-xl"
    >
      {/* Amount confirmation */}
      <div className="text-center mb-6">
        <div className="text-3xl font-bold bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent mb-2">
          ${selectedAmount.toFixed(2)}
        </div>
        <p className="text-slate-400">Almost there! Just need a few quick details</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name field */}
        <div className="space-y-2">
          <Label htmlFor="tipper-name" className="text-slate-300 flex items-center gap-2">
            <User className="w-4 h-4" />
            Your name
          </Label>
          <Input
            id="tipper-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your first name"
            className="bg-slate-700/80 border-slate-600 text-white placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            required
          />
        </div>

        {/* Contact type selection */}
        <div className="space-y-2">
          <Label className="text-slate-300">Preferred contact method</Label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {setContactType('email'); setContact('');}}
              className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg transition-all duration-200 ${
                contactType === 'email' 
                  ? 'bg-emerald-600 text-white' 
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              <Mail className="w-4 h-4" />
              Email
            </button>
            <button
              type="button"
              onClick={() => {setContactType('phone'); setContact('');}}
              className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg transition-all duration-200 ${
                contactType === 'phone' 
                  ? 'bg-emerald-600 text-white' 
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              <Phone className="w-4 h-4" />
              Phone
            </button>
          </div>
        </div>

        {/* Contact field */}
        <div className="space-y-2">
          <Label htmlFor="contact" className="text-slate-300">
            {contactType === 'email' ? 'Email address' : 'Phone number'}
          </Label>
          <Input
            id="contact"
            type={contactType === 'email' ? 'email' : 'tel'}
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder={
              contactType === 'email' 
                ? 'your@email.com' 
                : '+1 (555) 123-4567'
            }
            className="bg-slate-700/80 border-slate-600 text-white placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            required
          />
        </div>

        {/* Opt-in checkbox for SMS/email notifications (B1) */}
        <div className="space-y-2">
          <div className="flex items-start space-x-3 p-3 bg-slate-700/40 rounded-lg border border-slate-600">
            <Checkbox
              id="opt-in"
              checked={optIn}
              onCheckedChange={(checked) => setOptIn(checked as boolean)}
              className="mt-0.5"
            />
            <div className="flex-1">
              <Label htmlFor="opt-in" className="text-slate-300 text-sm leading-relaxed cursor-pointer">
                <div className="flex items-center gap-2 mb-1">
                  <Shield className="w-4 h-4 text-emerald-400" />
                  Get tip confirmation & optional reminders
                </div>
                <p className="text-xs text-slate-400">
                  We'll send a quick thank-you message when your tip is received. 
                  {contactType === 'phone' && ' You may also receive a polite reminder if payment is incomplete.'}
                </p>
              </Label>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 pt-4">
          <Button
            type="button"
            onClick={onBack}
            variant="outline"
            className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
          >
            Back
          </Button>
          <Button
            type="submit"
            disabled={!isFormValid() || isLoading}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-700 disabled:text-slate-500"
          >
            {isLoading ? 'Saving...' : 'Continue to Payment'}
          </Button>
        </div>
      </form>

      <p className="text-xs text-slate-500 mt-4 text-center">
        {optIn 
          ? "Your contact info will be stored securely and used only for tip-related communications"
          : "Your contact info will be used only for this transaction and not stored"
        }
      </p>
    </motion.div>
  );
}