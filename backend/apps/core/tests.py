from rest_framework.test import APITestCase


class HealthTests(APITestCase):

    def test_health(self):

        response = self.client.get(
            '/api/v1/health/'
        )

        self.assertEqual(
            response.status_code,
            200
        )

        self.assertEqual(
            response.data['database'],
            'connected'
        )


    def test_auth_required(self):

        response = self.client.get(
            '/api/v1/products/'
        )

        self.assertEqual(
            response.status_code,
            401
        )