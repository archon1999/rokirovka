from django.test import SimpleTestCase
from rest_framework.exceptions import ValidationError

from .models import Account
from .validation import signup_email, signup_password


class SignupValidationTests(SimpleTestCase):
    def test_password_rules_retain_validation_and_explain_each_failure_in_uzbek(self):
        user = Account(username="review-member", first_name="UzbekChessLearner", email="learner@example.com")
        examples = [
            ("A9z!", "Parol kamida 8 ta belgidan iborat bo‘lsin."),
            ("584930175620", "Parol faqat raqamlardan iborat bo‘lmasin."),
            ("password123", "Bu parol juda keng tarqalgan. Boshqa parol tanlang."),
            ("UzbekChessLearner", "Parol ism yoki email manziliga juda o‘xshash. Boshqa parol tanlang."),
        ]
        for password, message in examples:
            with self.subTest(password=password), self.assertRaises(ValidationError) as caught:
                signup_password(password, user)
            self.assertIn(message, caught.exception.detail["password"])
        signup_password("B1nary-Cloud.2026$", user)

    def test_invalid_email_has_an_actionable_uzbek_message(self):
        with self.assertRaises(ValidationError) as caught:
            signup_email("incomplete-address")
        self.assertIn("Email manzilini to‘liq kiriting", str(caught.exception.detail["email"]))
        signup_email("learner@example.com")
